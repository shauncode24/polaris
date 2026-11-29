from pydantic import BaseModel

from app.schemas.identity.role_fit import RoleFitResult


class FlagshipProject(BaseModel):
    name: str
    reason: str


class SkillConfidenceExplanation(BaseModel):
    skill: str
    explanation: str


class EngineeringHabit(BaseModel):
    observation: str
    is_strength: bool


class RecruiterPerspective(BaseModel):
    notices: list[str] = []
    decision: str = ""


class GithubPortfolioReviewLLMOutput(BaseModel):
    """Shape the model is asked to return: interpretation only. It never decides
    which technologies or scores exist; those are given as fact in the
    github_knowledge object it is handed.

    `role_fit` is not filled by this call: it is overwritten afterwards with
    services/identity/role_fit.get_role_fit(scope="github_only").
    """

    engineering_assessment: str = ""
    flagship_projects: list[FlagshipProject] = []
    role_fit: list[RoleFitResult] = []
    skill_confidence_explanations: list[SkillConfidenceExplanation] = []
    engineering_habits: list[EngineeringHabit] = []
    recruiter_perspective: RecruiterPerspective = RecruiterPerspective()
    resume_integration_suggestions: list[str] = []
    growth_story: str = ""
    improvement_roadmap: list[str] = []


class GithubPortfolioReviewReport(GithubPortfolioReviewLLMOutput):
    generated_at: str = ""
    analysis_degraded: bool = False