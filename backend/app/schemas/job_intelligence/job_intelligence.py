# backend/app/schemas/job_intelligence.py
from pydantic import BaseModel

from app.schemas.job_intelligence.company_intelligence import ExtractedCompanySignals


class RoleIdentity(BaseModel):
    """Title, designation and grade are separate things. A grade ("Senior
    Executive") is not engineering seniority ("Senior").
    """
    title: str | None = None
    designation: str | None = None
    grade: str | None = None
    function: str | None = None
    department: str | None = None
    location: str | None = None
    reports_to: str | None = None
    employment_type: str | None = None


class EligibilityRequirement(BaseModel):
    """e.g. {"requirement": "CGPA", "detail": "8+"} or
    {"requirement": "Education", "detail": "BTech/MTech in Computer Science"}.
    Kept as free-text detail rather than a strict numeric field — JDs
    phrase eligibility bars too inconsistently for a single numeric type
    to hold them all without silently dropping real ones.
    """
    requirement: str
    detail: str = ""


class ExperienceRequirement(BaseModel):
    """Its own object rather than text, because "hands-on experience through
    internships or projects" is a real requirement with no year count: a null
    `minimum_years` does not mean no experience is asked for.
    """
    raw: str | None = None
    experience_type: str = "not_specified"  # "internship_or_project" | "professional" | "not_specified"
    domain: str | None = None               # e.g. "full_stack_development"
    minimum_years: float | None = None
    proficiency_signal: str = "not_specified"


class QualificationRequirements(BaseModel):
    """Eligibility bars, separate from skills: a candidate can have every required
    skill and still be ineligible on education or CGPA.
    """
    education: list[str] = []
    eligibility: list[EligibilityRequirement] = []
    experience: ExperienceRequirement | None = None


class ExtractedSkillRequirement(BaseModel):
    """A skill with the description's own proficiency wording ("good knowledge of",
    "exposure to"), used for required_skills and nice_to_have, which both quote it.
    """
    skill: str
    proficiency_signal: str = "not_specified"  # "good_knowledge" | "hands_on" | "exposure" | "familiarity" | "not_specified"


class ExtractedImplicitSkill(BaseModel):
    """Each implicit skill carries the phrase it was inferred from ("evidence") and
    a confidence level, so that readers can tell "the job says this" from "the
    model inferred this".
    """
    skill: str
    evidence: str = ""
    confidence: str = "medium"  # "low" | "medium" | "high"


class ExtractedJobRequirements(BaseModel):
    """Role-side half of the combined extraction call."""
    required_skills: list[ExtractedSkillRequirement] = []
    implicit_skills: list[ExtractedImplicitSkill] = []
    architecture_topics: list[str] = []
    capabilities: list[str] = []
    nice_to_have: list[ExtractedSkillRequirement] = []
    responsibilities: list[str] = []
    role_identity: RoleIdentity = RoleIdentity()
    job_purpose: str | None = None
    qualification_requirements: QualificationRequirements = QualificationRequirements()
    company: str | None = None
    role: str | None = None


class ExtractedJobAndCompany(BaseModel):
    """The raw shape of the ONE LLM extraction call — see
    prompts/job_intelligence.py."""
    job: ExtractedJobRequirements
    company: ExtractedCompanySignals = ExtractedCompanySignals()


class EnrichedSkill(BaseModel):
    raw: str
    canonical: str
    category: str
    curriculum_phase: str
    requirement_type: str  # "required" | "implicit" | "nice_to_have"
    proficiency_signal: str = "not_specified"
    # Only meaningful for requirement_type == "implicit" (see
    # ExtractedImplicitSkill above). Left at their defaults for
    # required/nice_to_have entries, where the skill was a literal JD
    # quote rather than a model inference — "confidence" defaulting to
    # "high" there reflects that it's a direct citation, not a guess.
    evidence: str = ""
    confidence: str = "high"


class SeniorityLevel(BaseModel):
    level: str = "unspecified"  # "intern" | "junior" | "mid" | "senior" | "staff" | "unspecified"
    evidence: list[str] = []
    confidence: str = "low"  # "low" | "medium" | "high"


class ExtractionQuality(BaseModel):
    score: float = 0.0             # overall 0-1 composite
    job_completeness: float = 0.0  # fraction of job fields populated
    company_completeness: float = 0.0  # fraction of company fields populated
    label: str = "Low"
    reasons: list[str] = []


class InterviewFocusAreas(BaseModel):
    """Explicit focus areas (skills and architecture topics the description states) and
    inferred ones (added for the seniority, such as "system design and trade-off
    reasoning"), kept apart so a reader knows which is which.
    """
    explicit: list[str] = []
    inferred: list[str] = []


class ResumeKeywordTiers(BaseModel):
    """Keywords in three kinds: the job's own wording ("raw"), the normalized form
    ("canonical"), and those worth putting on a resume ("resume_relevant": skill
    and architecture terms, never role titles or company boilerplate). The flat
    `resume_keywords` list on JobIntelligenceProfile sits beside it.
    """
    raw: list[str] = []
    canonical: list[str] = []
    resume_relevant: list[str] = []


class JobIntelligenceProfile(BaseModel):
    """The Job Intelligence analogue of IdentityFacts — a user-independent
    representation of what a role requires. Never reads anything about a
    specific candidate.
    """
    id: str | None = None
    role: str | None = None
    company: str | None = None
    role_identity: RoleIdentity = RoleIdentity()
    job_purpose: str = ""
    responsibilities: list[str] = []
    enriched_required_skills: list[EnrichedSkill] = []
    enriched_implicit_skills: list[EnrichedSkill] = []
    enriched_nice_to_have: list[EnrichedSkill] = []
    capabilities: list[str] = []
    architecture_topics: list[str] = []
    qualification_requirements: QualificationRequirements = QualificationRequirements()
    seniority_signal: SeniorityLevel = SeniorityLevel()
    # A flat list; resume_keyword_tiers has the same words by kind.
    resume_keywords: list[str] = []
    resume_keyword_tiers: ResumeKeywordTiers = ResumeKeywordTiers()
    interview_focus_areas: list[str] = []
    interview_focus: InterviewFocusAreas = InterviewFocusAreas()
    extraction_quality: ExtractionQuality = ExtractionQuality()
    source_text_hash: str = ""
    created_at: str | None = None

    @property
    def all_required_technologies(self) -> list[str]:
        return sorted({
            s.canonical for s in self.enriched_required_skills + self.enriched_implicit_skills
        })

    @property
    def canonical_skills_map(self) -> dict[str, str]:
        out: dict[str, str] = {}
        for group, rtype in (
            (self.enriched_required_skills, "required"),
            (self.enriched_implicit_skills, "implicit"),
            (self.enriched_nice_to_have, "nice_to_have"),
        ):
            for s in group:
                out.setdefault(s.canonical, rtype)
        return out


class JobIntelligenceSummary(BaseModel):
    id: str
    role: str | None = None
    company: str | None = None
    seniority_level: str = "unspecified"
    extraction_quality_label: str = "Low"
    created_at: str | None = None
    is_primary: bool = False
    # Latest comparison against the user's evidence; null until the job has
    # been run through the skill-gap analysis, and again once the evidence
    # changes.
    overall_match_percentage: float | None = None
    overall_match_label: str | None = None
