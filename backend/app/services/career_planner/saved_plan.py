"""A goal's saved plan: reading it back, and which of its tasks are done.

The ticks live in the plan's own JSON, so a new plan starts without any.
"""
from app.models.inference import CareerPlan
from app.schemas.career_planner.career_plan import CareerPlanResponse, DoneTask


def _tasks(plan_json: dict) -> set[tuple[int, int]]:
    return {
        (day["day"], place)
        for day in plan_json.get("daily_plan") or []
        for place in range(len(day.get("tasks") or []))
    }


def _done(plan_json: dict) -> set[tuple[int, int]]:
    return {(day, place) for day, place in plan_json.get("done_tasks") or []}


def tasks_done_pct(plan_json: dict) -> float:
    tasks = _tasks(plan_json)
    return round(100 * len(_done(plan_json) & tasks) / len(tasks), 1) if tasks else 0.0


def set_task_done(plan: CareerPlan, change: DoneTask) -> bool:
    """False when the plan has no such task."""
    task = (change.day, change.task)
    if task not in _tasks(plan.plan_json):
        return False
    done = _done(plan.plan_json)
    done = done | {task} if change.done else done - {task}
    # A new dictionary: a change inside the old one wouldn't be saved.
    plan.plan_json = {**plan.plan_json, "done_tasks": sorted(done)}
    return True


def plan_response(plan: CareerPlan) -> CareerPlanResponse:
    saved = plan.plan_json
    return CareerPlanResponse(
        plan_id=str(plan.id),
        goal_id=str(plan.goal_id),
        generated_at=plan.created_at,
        days_available=saved.get("days_available") or len(saved.get("daily_plan") or []),
        relevant_domains=saved.get("relevant_domains") or [],
        daily_plan=saved.get("daily_plan") or [],
        check_ins=saved.get("check_ins") or [],
        degraded=bool(saved.get("degraded")),
        topic_signals=saved.get("topic_signals") or [],
        target_job=saved.get("target_job"),
        study_plan=saved.get("study_plan"),
        done_tasks=sorted(_done(saved)),
    )
