# backend/app/schemas/career_plan.py
from datetime import date, datetime
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

from app.schemas.interview.study import LeetcodeTopic, StudyPlan


# The lengths of the columns they are saved in.
GoalTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
Priority = Annotated[str, StringConstraints(strip_whitespace=True, max_length=50)]


class GoalCreateRequest(BaseModel):
    title: GoalTitle
    deadline: date | None = None
    priority: Priority | None = None
    job_intelligence_id: str | None = None


class GoalUpdateRequest(BaseModel):
    title: GoalTitle | None = None
    deadline: date | None = None
    priority: Priority | None = None


class GoalResponse(BaseModel):
    id: str
    title: str
    deadline: date | None = None
    priority: str | None = None
    status_pct: float
    created_at: datetime
    job_intelligence_id: str | None = None


class DailyPlanItem(BaseModel):
    day: int
    theme: str = ""
    day_type: str = ""
    tasks: list[str] = []
    deliverable: str = ""
    estimated_time: str = ""
    rationale: str = ""
    source: str = "llm"  # "llm" | "fallback"
    # The study plan's LeetCode topics this day names. Set by code, never by the model.
    links: list[LeetcodeTopic] = []


class DoneTask(BaseModel):
    """One task of a saved plan: `task` is its place in that day's list."""
    plan_id: str
    day: int
    task: int = Field(ge=0)
    done: bool


class CareerPlanLLMOutput(BaseModel):
    daily_plan: list[DailyPlanItem] = []


class TopicSignal(BaseModel):
    domain: str
    topic: str
    suggested_order: int
    coverage: str
    confidence: float | None = None
    reasons: list[str] = []

class TargetJobSummary(BaseModel):
    role: str | None = None
    company: str | None = None
    overall_match_percentage: float | None = None
    overall_match_label: str | None = None
    missing_skills: list[str] = []
    have_skills: list[str] = []


class CareerPlanResponse(BaseModel):
    plan_id: str
    goal_id: str
    days_available: int
    relevant_domains: list[str] = []
    daily_plan: list[DailyPlanItem]
    check_ins: list[str]
    generated_at: datetime
    degraded: bool = False
    topic_signals: list[TopicSignal] = []
    target_job: TargetJobSummary | None = None
    done_tasks: list[tuple[int, int]] = []  # (day, place in that day's tasks)
    study_plan: StudyPlan | None = None  # the target job's gaps this plan was built around