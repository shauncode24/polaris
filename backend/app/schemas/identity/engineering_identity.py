from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, field_validator

from app.schemas.identity.role_fit import RoleFitResult  # noqa: F401 — re-exported as part of IdentityFacts typing


class TopSkillEntry(BaseModel):
    """One entry in IdentityFacts.top_skills — typed to match exactly what
    confidence_reconciliation.reconcile_skill_confidence() returns: the
    original `confidence` (post-discount), the pre-discount `raw_confidence`,
    a list of `confidence_flags` explaining any discount, and the backing
    `sources` / `corroboration_count` from SkillEvidence.
    """
    skill: str
    confidence: float
    raw_confidence: float = 0.0  # populated by reconcile_skill_confidence; 0.0 = no discount applied
    confidence_flags: list[str] = []
    sources: list[str] = []
    corroboration_count: int = 0


class PortfolioNarrativeFacts(BaseModel):
    """Subset of PortfolioNarrativeReport fields that are surfaced inside
    IdentityFacts so Identity's synthesis can reason over the portfolio-wide
    signal from the Projects module. Intentionally the human-readable
    narrative strings only — the raw counts live on PortfolioNarrativeReport
    and don't need to be duplicated here.
    """
    narrative: str = ""
    testing_pattern: str = ""
    collaboration_pattern: str = ""
    specialization: str = ""
    biggest_weakness: str = ""
    analysis_degraded: bool = False


# ---------------------------------------------------------------------------
# Polaris Identity: the structured professional profile
#
# The user's professional history as it was when an EngineeringIdentity
# snapshot was made, taken only from the domain tables (Experience, Education,
# Project, User, Goal) and deduplicated by the same normalize_name() rule as
# elsewhere. It owns none of that data; it reconciles and snapshots it.
#
# Every field is optional or defaulted, so a stored facts_json without a
# "profile" key reads as profile=None.
# ---------------------------------------------------------------------------

class ProfileExperienceEntry(BaseModel):
    """Deduplicated resume experience record — one per unique role+company
    combination. Sourced from the Experience table (facts layer).

    Evidence provenance:
      Source table: experiences (facts.py::Experience)
      Deduplication key: normalize_name(role) + "@" + normalize_name(company)
      Source event: resume upload (resume parser → resume_extraction.py)
    """
    role: str
    company: str
    start_date: str | None = None  # ISO date string, e.g. "2022-06-01"
    end_date: str | None = None    # None means current position
    stack: list[str] = []          # Raw stack strings from resume
    bullets: list[str] = []        # Achievement/responsibility bullets


class ProfileEducationEntry(BaseModel):
    """Deduplicated education record. Sourced from the Education table.

    Evidence provenance:
      Source table: educations (facts.py::Education)
      Deduplication key: normalize_name(institution) + "@" + normalize_name(degree)
      Source event: resume upload
    """
    institution: str
    degree: str | None = None
    field_of_study: str | None = None
    end_date: str | None = None  # None for current students
    is_current: bool = False


class ProfileProjectEntry(BaseModel):
    """Deduplicated project record with GitHub link status. Sourced from
    the Project table.

    Evidence provenance:
      Source table: projects (facts.py::Project)
      Deduplication key: normalize_name(name)
      Source event: resume upload and/or manual project creation
      GitHub link: repo_link_status tracks whether a GitHub repo has been
        confirmed as backing this project (confirmed > unmatched > rejected)
    """
    name: str
    description: str | None = None
    stack: list[str] = []
    repo_link_status: str = "unmatched"  # "confirmed" | "unmatched" | "rejected"


class PolarisProfileFacts(BaseModel):
    """The structured professional profile in IdentityFacts: a reconciled,
    deduplicated snapshot of the domain data when the identity was generated. It
    is not a copy of the domain tables; it answers "who is this engineer,
    professionally?" at a glance:

      Domain data (Experience, Education, Project, User, Goal)
           ↓
      build_profile_facts(): dedupe, reconcile, snapshot
           ↓
      PolarisProfileFacts (inside IdentityFacts, saved in facts_json)
           ↓
      Readers (identity API, career planner, interview agent)

    Every field has a default, so a stored facts_json without a profile reads as
    profile=None.
    """
    experiences: list[ProfileExperienceEntry] = []
    education: list[ProfileEducationEntry] = []
    projects: list[ProfileProjectEntry] = []

    # Career direction — from User.target_roles / User.target_companies
    target_roles: list[str] = []
    target_companies: list[str] = []

    # Active goal count — how many in-progress goals exist (not the full
    # Goal objects — those belong to the career domain, not identity)
    active_goal_count: int = 0


class IdentityFacts(BaseModel):
    top_skills: list[TopSkillEntry] = []
    role_fit: list[RoleFitResult] = []
    # Hash of the all_sources scoped skill evidence that produced
    # role_fit. Read back on the next refresh to decide whether the
    # evidence actually changed, or whether the previous role_fit
    # rating can be safely reused instead of paying for (and risking
    # temperature-driven drift from) another LLM call.
    role_fit_evidence_hash: str = ""
    resume_score: float | None = None
    resume_grade: str | None = None
    github_summary: dict = {}
    github_progress: dict = {}
    architecture_maturity: dict = {}
    technology_depth_highlights: list[dict] = []
    technology_breadth: dict = {}
    leetcode_summary: dict = {}
    leetcode_topic_mastery: list[dict] = []
    engineering_quadrant: dict | None = None
    company_readiness: list[dict] = []
    coverage_gaps: dict = {}
    timeline_plausibility_notes: list[dict] = []
    active_goals: list[dict] = []
    recent_job_matches: list[dict] = []
    claim_risk_details: list[dict] = []
    # Per source, {"as_of", "age_days", "is_stale", "connected"}, such as
    # source_freshness["github"], so that a reader (a person or the synthesis
    # model) can see how current each blended-in part is.
    source_freshness: dict = {}
    # Completeness derived from source_freshness: how many sources are connected,
    # stale or missing, with a coarse label. It tells "no GitHub evidence because
    # none is connected" from "a considered, complete picture".
    evidence_coverage: dict = {}
    # Portfolio-wide signals from PortfolioNarrativeReview (testing and
    # collaboration patterns, specialization, biggest weakness). None until a
    # narrative has been generated, which needs enough synced projects.
    portfolio_narrative: PortfolioNarrativeFacts | None = None
    # The structured professional profile; None on snapshots stored without one.
    profile: PolarisProfileFacts | None = None


class NarrativeClaim(BaseModel):
    """One narrative statement, marked as a citation of a computed fact or the
    model's own judgment. "grounded_in" says in plain words which fact is
    cited (e.g. "Docker: 81% confidence, from 2 kinds of evidence")
    when kind == "fact", and is optional context when kind == "interpretation"
    (e.g. "synthesized from technology_breadth + engineering_quadrant").
    """
    statement: str
    kind: str = "interpretation"  # "fact" | "interpretation"
    grounded_in: str = ""


class IdentityLLMOutput(BaseModel):
    headline: str = ""
    summary: str = ""
    strongest_signals: list[NarrativeClaim] = []
    biggest_gaps: list[NarrativeClaim] = []
    contradictions: list[str] = []
    recommended_focus: str = ""
    # The model's plain reading of source_freshness and evidence_coverage, e.g.
    # "Your GitHub picture is 21 days old, but your resume was updated 2 days ago,
    # so treat the GitHub signals below as slightly dated."
    freshness_note: str = ""

    @field_validator("strongest_signals", "biggest_gaps", mode="before")
    @classmethod
    def validate_narrative_claims(cls, v):
        if not isinstance(v, list):
            return v
        cleaned = []
        for item in v:
            if isinstance(item, str):
                cleaned.append({"statement": item, "kind": "interpretation", "grounded_in": ""})
            else:
                cleaned.append(item)
        return cleaned


class EngineeringIdentityReport(BaseModel):
    id: UUID | None = None
    facts: IdentityFacts
    narrative: IdentityLLMOutput
    generated_at: datetime | None = None
    analysis_degraded: bool = False
    # The event that produced this snapshot: "resume upload", "resume analysis",
    # "github sync", "leetcode sync", "leetcode manual submission", "job
    # description analysis", "claim audit", "project link confirmed", "project
    # link removed", or "manual_refresh" for POST /identity/refresh.
    source_event: str = "manual_refresh"
    # A stored snapshot is never deleted or rewritten, since Weekly Brief compares
    # them, but one can be flagged as wrong afterwards (e.g. a GitHub outage fed a
    # bad score into its facts).
    is_invalidated: bool = False
    invalidated_reason: str | None = None
    invalidated_at: datetime | None = None


class InvalidateIdentityRequest(BaseModel):
    reason: str