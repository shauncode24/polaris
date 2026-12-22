# backend/app/api/career.py
from datetime import datetime, timezone
import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.goals import Goal
from app.models.inference import CareerPlan
from app.models.job_intelligence import JobIntelligenceProfileRow
from app.schemas.career_planner.career_plan import (
    CareerPlanResponse, DoneTask, GoalCreateRequest, GoalUpdateRequest, GoalResponse, TargetJobSummary,
)
from app.services.career_planner.context_builder import build_career_plan_context
from app.services.career_planner.plan_generation import generate_career_plan
from app.api.background_jobs import run_in_background
from app.api.deps import get_current_user
from app.models.facts import User
from app.services.career_planner.saved_plan import plan_response, set_task_done, tasks_done_pct
from uuid import UUID as UUIDType

router = APIRouter(prefix="/goals", tags=["goals"])

logger = logging.getLogger(__name__)


def _build_check_ins(days_available: int) -> list[str]:
    if days_available < 5:
        return ["Final review day before the interview/deadline"]
    return [f"Day {d} check-in" for d in range(3, days_available + 1, 3)] + [
        "Final review day before the interview/deadline"
    ]


def _to_goal_response(goal: Goal) -> GoalResponse:
    return GoalResponse(
        id=str(goal.id), title=goal.title, deadline=goal.deadline,
        priority=goal.priority, status_pct=goal.status_pct, created_at=goal.created_at,
        job_intelligence_id=str(goal.job_intelligence_id) if goal.job_intelligence_id else None,
    )


@router.post("", response_model=GoalResponse)
async def create_goal(payload: GoalCreateRequest, current_user: User = Depends(get_current_user), db=Depends(get_db)):
    user = current_user

    job_intelligence_id = None
    if payload.job_intelligence_id:
        try:
            candidate_id = UUIDType(payload.job_intelligence_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid job_intelligence_id.")
        job_result = await db.execute(
            select(JobIntelligenceProfileRow.id).where(
                JobIntelligenceProfileRow.id == candidate_id,
                JobIntelligenceProfileRow.user_id == user.id,
            )
        )
        if job_result.scalar_one_or_none() is None:
            raise HTTPException(status_code=404, detail="Analyzed job not found.")
        job_intelligence_id = candidate_id

    goal = Goal(
        user_id=user.id,
        job_intelligence_id=job_intelligence_id,
        title=payload.title,
        deadline=payload.deadline,
        priority=payload.priority,
        status_pct=0.0,
    )
    db.add(goal)
    await db.commit()
    await db.refresh(goal)
    logger.info("Created goal '%s' (id=%s, deadline=%s)", goal.title, goal.id, goal.deadline)
    return _to_goal_response(goal)


@router.get("", response_model=list[GoalResponse])
async def list_goals(current_user: User = Depends(get_current_user), db=Depends(get_db)):
    user = current_user
    result = await db.execute(
        select(Goal).where(Goal.user_id == user.id).order_by(Goal.created_at.desc())
    )
    return [_to_goal_response(g) for g in result.scalars().all()]


@router.patch("/{goal_id}", response_model=GoalResponse)
async def update_goal(
    goal_id: UUID, payload: GoalUpdateRequest,
    current_user: User = Depends(get_current_user), db=Depends(get_db),
):
    result = await db.execute(select(Goal).where(Goal.id == goal_id, Goal.user_id == current_user.id))
    goal = result.scalar_one_or_none()
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")

    if payload.title is not None:
        goal.title = payload.title
    # Sent as null, these two are cleared; left out, they stay.
    if "deadline" in payload.model_fields_set:
        goal.deadline = payload.deadline
    if "priority" in payload.model_fields_set:
        goal.priority = payload.priority

    await db.commit()
    await db.refresh(goal)
    return _to_goal_response(goal)


@router.delete("/{goal_id}")
async def delete_goal(goal_id: UUID, current_user: User = Depends(get_current_user), db=Depends(get_db)):
    result = await db.execute(select(Goal).where(Goal.id == goal_id, Goal.user_id == current_user.id))
    goal = result.scalar_one_or_none()
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    await db.execute(delete(CareerPlan).where(CareerPlan.goal_id == goal.id))
    await db.delete(goal)
    await db.commit()
    return {"status": "deleted"}


async def _latest_plan(db: AsyncSession, user_id, goal_id: UUID, lock: bool = False) -> CareerPlan | None:
    query = (
        select(CareerPlan)
        .where(CareerPlan.goal_id == goal_id, CareerPlan.user_id == user_id)
        .order_by(CareerPlan.created_at.desc())
        .limit(1)
    )
    return await db.scalar(query.with_for_update() if lock else query)


async def _own_goal(db: AsyncSession, user_id, goal_id: UUID) -> Goal:
    goal = await db.scalar(select(Goal).where(Goal.id == goal_id, Goal.user_id == user_id))
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    return goal


@router.get("/{goal_id}/plan", response_model=CareerPlanResponse | None)
async def get_plan_for_goal(goal_id: UUID, current_user: User = Depends(get_current_user), db=Depends(get_db)):
    """The goal's saved plan, or null while it has none. Never makes one."""
    await _own_goal(db, current_user.id, goal_id)
    plan = await _latest_plan(db, current_user.id, goal_id)
    return plan_response(plan) if plan is not None else None


@router.put("/{goal_id}/plan/tasks", response_model=CareerPlanResponse)
async def mark_plan_task(
    goal_id: UUID, payload: DoneTask,
    current_user: User = Depends(get_current_user), db=Depends(get_db),
):
    """Ticks one task of the goal's plan, or takes the tick away."""
    goal = await _own_goal(db, current_user.id, goal_id)
    plan = await _latest_plan(db, current_user.id, goal_id, lock=True)  # two ticks at once keep both
    if plan is None:
        raise HTTPException(status_code=404, detail="This goal has no plan yet.")
    if str(plan.id) != payload.plan_id:
        raise HTTPException(status_code=409, detail="This plan was replaced by a newer one. Reload the page.")
    if not set_task_done(plan, payload):
        raise HTTPException(status_code=404, detail="That task isn't in this plan.")
    goal.status_pct = tasks_done_pct(plan.plan_json)
    await db.commit()
    return plan_response(plan)


@router.post("/{goal_id}/plan", response_model=CareerPlanResponse)
async def generate_plan_for_goal(goal_id: UUID, current_user: User = Depends(get_current_user), db=Depends(get_db)):
    user_id = current_user.id

    result = await db.execute(select(Goal).where(Goal.id == goal_id, Goal.user_id == user_id))
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Goal not found")

    async def work(job_db: AsyncSession):
        return await _build_and_save_plan(job_db, user_id, goal_id)

    return await run_in_background(user_id, "career_plan", work, inputs=(goal_id,))


async def _build_and_save_plan(db: AsyncSession, user_id, goal_id: UUID) -> CareerPlanResponse:
    goal = await db.scalar(select(Goal).where(Goal.id == goal_id, Goal.user_id == user_id))
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")

    context = await build_career_plan_context(db, user_id, goal)
    await db.close()  # Release the connection back to the pool before starting slow LLM calls

    llm_output, degraded = await generate_career_plan(context)
    check_ins = _build_check_ins(context["days_available"])

    target_job_ctx = context.get("target_job")
    target_job_summary = (
        TargetJobSummary(
            role=target_job_ctx.get("role"),
            company=target_job_ctx.get("company"),
            overall_match_percentage=target_job_ctx.get("overall_match_percentage"),
            overall_match_label=target_job_ctx.get("overall_match_label"),
            missing_skills=[m["skill"] for m in target_job_ctx.get("missing_skills", []) if m.get("skill")],
            have_skills=target_job_ctx.get("have_skills", []),
        )
        if target_job_ctx else None
    )

    plan_row = CareerPlan(
        user_id=user_id,
        goal_id=goal_id,
        plan_json={
            "daily_plan": [d.model_dump() for d in llm_output.daily_plan],
            "check_ins": check_ins,
            "days_available": context["days_available"],
            "relevant_domains": context.get("relevant_domains", []),
            "topic_signals": context["topic_signals"],
            "target_job": target_job_summary.model_dump() if target_job_summary else None,
            "study_plan": context.get("study_plan"),
            "degraded": degraded,
        },
        created_at=datetime.now(timezone.utc),
    )
    db.add(plan_row)
    # Nothing in the new plan is done yet.
    await db.execute(update(Goal).where(Goal.id == goal_id, Goal.user_id == user_id).values(status_pct=0.0))
    await db.commit()
    await db.refresh(plan_row)

    logger.info(
        "Career plan generated and persisted (plan_id=%s, degraded=%s)", plan_row.id, degraded
    )

    return plan_response(plan_row)
