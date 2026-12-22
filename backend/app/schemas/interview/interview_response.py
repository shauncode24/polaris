# backend/app/schemas/interview/interview_response.py
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, StringConstraints

Question = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]
Correction = Annotated[str, StringConstraints(max_length=4000)]
TargetName = Annotated[str, StringConstraints(max_length=255)]


class InterviewAskRequest(BaseModel):
    question: Question
    target_role: TargetName | None = None
    target_company: TargetName | None = None
    job_intelligence_id: str | None = None
    # Asks for an answer written for no job, rather than for the primary target.
    general: bool = False
    session_id: str | None = None
    parent_response_id: str | None = None
    correction: Correction | None = None


class CoachingNote(BaseModel):
    focus: str
    note: str


class BlueprintClassification(BaseModel):
    blueprint_key: str
    reason: str = ""
    # How confident the classifier is in the match, and the competencies it thinks
    # the question tests, independent of the matched blueprint's own hints. The
    # tags are filtered to CANONICAL_COMPETENCIES (competency_tagging.py) before
    # use.
    confidence: str = "medium"  # "low" | "medium" | "high"
    competency_tags: list[str] = []


class GroundingReport(BaseModel):
    """Deterministic, non-LLM check — never rewrites the answer, only
    reports. See services/interview/grounding.py. This SAME shape is
    reused for two distinct passes:
      - validate_plan(): runs on the structured AnswerPlan, BEFORE any
        prose exists — this is what actually gates a re-plan attempt.
      - validate_answer(): runs on the final prose, AFTER generation —
        a last-line defensive scan, purely advisory.
    """
    unverifiable_claims: list[str] = []
    uses_flagged_project: bool = False
    possible_fabricated_entities: list[str] = []


class PlanEvidenceCitation(BaseModel):
    """One piece of evidence the plan is relying on — `source` MUST be
    a real, literal name from the candidate's profile (a project name,
    a "{role} at {company}" experience label, or a github_repos entry's
    name); `fact` is the specific detail drawn from that source.
    """
    source: str
    fact: str


class PlanSection(BaseModel):
    """One blueprint section, filled with factual notes — NOT yet
    styled prose. All persona/voice work happens later, in the
    prose-generation stage, over content already validated against the
    real profile.
    """
    label: str
    content: str


class AnswerPlan(BaseModel):
    """The intermediate stage: the model reasons over the whole real profile here,
    once, and commits to citable facts. Prose generation may only restyle this
    object.
    """
    question_type: str = ""
    blueprint_used: str = ""
    competencies: list[str] = []
    stories_used: list[str] = []
    sections: list[PlanSection] = []
    cited_evidence: list[PlanEvidenceCitation] = []
    follow_up_questions: list[str] = []
    coaching: list[CoachingNote] = []
    insufficient_context: bool = False
    context_note: str = ""
    claims_needing_verification: list[str] = []


class ProseOutput(BaseModel):
    """The narrow, low-risk second-stage output — restyles an already-
    validated AnswerPlan into spoken-style prose. Never carries new
    facts.
    """
    answer: str = ""
    answer_short: str = ""


class InterviewLLMOutput(BaseModel):
    question_type: str
    blueprint_used: str = ""
    competencies: list[str] = []
    stories_used: list[str] = []
    answer: str = ""
    answer_short: str = ""
    follow_up_questions: list[str] = []
    coaching: list[CoachingNote] = []
    insufficient_context: bool = False
    # WHY insufficient_context is true: "empty_profile" |
    # "model_declined" | "grounding_rejected". "" whenever false.
    insufficient_context_reason: str = ""
    context_note: str = ""
    claims_needing_verification: list[str] = []
    grounding: GroundingReport = GroundingReport()
    # Which prompts generated this output: short hashes of the plan and prose
    # prompts, set by generate_interview_response().
    prompt_version: str = ""


class InterviewResponseOutput(BaseModel):
    response_id: str | None = None
    question: str
    question_type: str
    blueprint_used: str = ""
    answer: str
    answer_short: str = ""
    stories_used: list[str] = []
    competencies: list[str] = []
    follow_up_questions: list[str] = []
    coaching: list[CoachingNote] = []
    insufficient_context: bool = False
    insufficient_context_reason: str = ""
    context_note: str = ""
    target_role: str | None = None
    target_company: str | None = None
    created_at: datetime | None = None
    claims_needing_verification: list[str] = []
    grounding: GroundingReport = GroundingReport()
    session_id: str | None = None
    parent_response_id: str | None = None
    correction_of: str | None = None
    suggested_action: str | None = None
    trace_id: str | None = None
    # The job whose context was used, whether the caller named it or not.
    job_intelligence_id: str | None = None
    # Set when no job_intelligence_id was passed and the user's primary target (or
    # an active goal's job) was attached instead, so the page can say so.
    # job_context_source is "primary" or "goal".
    auto_attached_job_intelligence_id: str | None = None
    job_context_source: str | None = None
    # Prompt version, for tracing and regression checks: "<plan hash>/<prose
    # hash>", derived from the prompts' text, so it changes whenever they do.
    prompt_version: str | None = None


class InterviewSessionSummary(BaseModel):
    id: str
    question: str
    question_type: str
    target_role: str | None = None
    target_company: str | None = None
    created_at: datetime
    session_id: str | None = None


class CorrectionRequest(BaseModel):
    parent_response_id: str
    correction: Question  # the same limits
