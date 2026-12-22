# -*- coding: utf-8 -*-
"""Builds IdentityFacts, the only input the Engineering Identity synthesis call
(identity_synthesizer.py) may reason over, apart from role_fit, which the
model itself judges (services/identity/role_fit.py). It collects the facts
every module already computes.

top_skills is the top slice of get_reconciled_skill_confidences
(services/evidence/confidence.py), which the skill gap reads too, so a
skill's confidence can't differ between the two.

The all-sources role fit is reused from the previous snapshot while its
evidence is unchanged (see _compute_evidence_hash and _get_cached_role_fit).

source_freshness and evidence_coverage come from freshness.py, which reads
timestamps directly, whatever each source has to say.
"""

import hashlib
import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.facts import Education, Experience, Project, Resume, User
from app.models.job_intelligence import GapAnalysisResultRow, JobIntelligenceProfileRow
from app.models.goals import Goal
from app.models.inference import (
    ResumeAnalysis,
    SkillEvidence,
    ProjectClaimAuditReview,
    EngineeringIdentity,
)
from app.models.structure import Skill
from app.schemas.identity.engineering_identity import (
    IdentityFacts,
    PolarisProfileFacts,
    PortfolioNarrativeFacts,
    ProfileEducationEntry,
    ProfileExperienceEntry,
    ProfileProjectEntry,
)
from app.services.evidence.confidence import (
    build_evidence_details,
    get_all_skill_confidences,
    get_claim_risk_details,
    get_reconciled_skill_confidences,
)
from app.services.evidence.review import dedupe_visible
from app.services.evidence.scoring import compute_corroboration_count
from app.services.projects.linking import normalize_name
from app.services.github.github_knowledge import build_github_knowledge_object
from app.services.identity.freshness import compute_evidence_coverage, compute_source_freshness
from app.services.identity.role_fit import build_scoped_skill_evidence, get_role_fit
from app.services.leetcode.engineering_snapshot import compute_engineering_snapshot
from app.services.leetcode.leetcode_knowledge import build_leetcode_knowledge_object
from app.services.projects.portfolio_narrative import get_latest_portfolio_narrative
from app.services.resume.analysis.coverage import analyze_cross_source_coverage

MAX_TOP_SKILLS = 10
MAX_TECH_DEPTH_HIGHLIGHTS = 6
MAX_RECENT_JOB_MATCHES = 3
MAX_COMPANY_READINESS_ENTRIES = 5

DEEP_OR_BETTER_DEPTH_FLOOR = 55


# --- Top skills implementation -------------------------------------------------
async def _get_top_skills(db: AsyncSession, user_id, limit: int = MAX_TOP_SKILLS) -> list[dict]:
    """The top `limit` skills by reconciled confidence. Discounts are applied before
    the cut, so a discounted skill can drop out of the list.
    """
    reconciled = await get_reconciled_skill_confidences(db, user_id)
    if not reconciled:
        return []
    ranked = sorted(reconciled.values(), key=lambda e: e["confidence"], reverse=True)
    return ranked[:limit]


# --- Latest resume helpers ---------------------------------------------------
async def _get_latest_resume(db: AsyncSession, user_id) -> Resume | None:
    result = await db.execute(
        select(Resume).where(Resume.user_id == user_id).order_by(Resume.created_at.desc()).limit(1)
    )
    return result.scalar_one_or_none()

async def _get_latest_resume_analysis(db: AsyncSession, user_id) -> dict | None:
    result = await db.execute(
        select(ResumeAnalysis)
        .where(ResumeAnalysis.user_id == user_id)
        .order_by(ResumeAnalysis.created_at.desc())
        .limit(1)
    )
    row = result.scalar_one_or_none()
    return row.analysis_json if row else None

# --- Active goals -----------------------------------------------------------
async def _get_active_goals(db: AsyncSession, user_id) -> list[dict]:
    result = await db.execute(
        select(Goal)
        .where(Goal.user_id == user_id)
        .where(Goal.status_pct < 100.0)
        .order_by(Goal.deadline.asc().nullslast())
    )
    return [
        {
            "title": g.title,
            "deadline": g.deadline.isoformat() if g.deadline else None,
            "priority": g.priority,
            "status_pct": g.status_pct,
        }
        for g in result.scalars().all()
    ]

# --- Recent job matches ------------------------------------------------------
async def _get_recent_job_matches(db: AsyncSession, user_id, limit: int = MAX_RECENT_JOB_MATCHES) -> list[dict]:
    result = await db.execute(
        select(GapAnalysisResultRow, JobIntelligenceProfileRow)
        .join(JobIntelligenceProfileRow, JobIntelligenceProfileRow.id == GapAnalysisResultRow.job_intelligence_id)
        .where(GapAnalysisResultRow.user_id == user_id)
        .order_by(GapAnalysisResultRow.created_at.desc())
    )
    out = []
    seen_jobs: set = set()
    for gap, job in result.all():
        if job.id in seen_jobs:
            continue  # one entry per job: its newest comparison
        seen_jobs.add(job.id)
        profile = job.profile_json or {}
        overall = gap.overall_match_json or {}
        out.append({
            "role": profile.get("role"),
            "company": profile.get("company"),
            "match_percentage": overall.get("percentage"),
            "match_label": overall.get("label"),
        })
        if len(out) >= limit:
            break
    return out

# --- Profile facts ---
async def build_profile_facts(db: AsyncSession, user_id) -> PolarisProfileFacts:
    """Builds the canonical PolarisProfileFacts snapshot from existing domain
    tables. This is the bridge between raw domain facts and the Polaris
    Identity layer:

      Experience / Education / Project / User / Goal  (facts tables)
              ↓  dedup  ↓  reconcile  ↓  snapshot
      PolarisProfileFacts  →  persisted in IdentityFacts.profile

    Deduplication uses the same normalize_name() rule every other module
    (profile.py, context_builder.py, overview.py) already uses, so a
    skill that appears on two resume re-uploads is counted once.

    User isolation: every query is scoped to user_id. No cross-user access
    is possible because every query has an explicit .where(...user_id==...).
    """
    # Career direction — User.target_roles / User.target_companies
    user_result = await db.execute(select(User).where(User.id == user_id))
    user = user_result.scalar_one_or_none()
    target_roles: list[str] = (user.target_roles or []) if user else []
    target_companies: list[str] = (user.target_companies or []) if user else []

    # Active goal count
    goal_result = await db.execute(
        select(Goal).where(Goal.user_id == user_id).where(Goal.status_pct < 100.0)
    )
    active_goal_count = len(list(goal_result.scalars().all()))

    # Experiences — deduplicated by role+company (same rule as profile.py)
    exp_result = await db.execute(
        select(Experience)
        .where(Experience.user_id == user_id)
        .order_by(Experience.start_date.desc().nullsfirst(), Experience.created_at.desc())
    )
    experiences: list[ProfileExperienceEntry] = [
        ProfileExperienceEntry(
            role=e.role,
            company=e.company,
            start_date=e.start_date.isoformat() if e.start_date else None,
            end_date=e.end_date.isoformat() if e.end_date else None,
            stack=e.stack or [],
            bullets=e.bullets or [],
        )
        for e in dedupe_visible("experiences", list(exp_result.scalars().all()))
    ]

    # Education — deduplicated by institution+degree (same rule as profile.py)
    edu_result = await db.execute(
        select(Education)
        .where(Education.user_id == user_id)
        .order_by(Education.end_date.desc().nullsfirst(), Education.created_at.desc())
    )
    education: list[ProfileEducationEntry] = [
        ProfileEducationEntry(
            institution=e.institution,
            degree=e.degree,
            field_of_study=e.field_of_study,
            end_date=e.end_date.isoformat() if e.end_date else None,
            is_current=e.is_current,
        )
        for e in dedupe_visible("education", list(edu_result.scalars().all()))
    ]

    # Projects — deduplicated by name (same rule as profile.py, projects/overview.py)
    proj_result = await db.execute(
        select(Project)
        .where(Project.user_id == user_id)
        .order_by(Project.created_at.desc())
    )
    projects: list[ProfileProjectEntry] = [
        ProfileProjectEntry(
            name=p.name,
            description=p.description,
            stack=p.stack or [],
            repo_link_status=p.repo_link_status,
        )
        for p in dedupe_visible("projects", list(proj_result.scalars().all()))
    ]

    return PolarisProfileFacts(
        experiences=experiences,
        education=education,
        projects=projects,
        target_roles=target_roles,
        target_companies=target_companies,
        active_goal_count=active_goal_count,
    )

# --- Technology breadth helper ------------------------------------------------
def _build_technology_breadth(github_knowledge: dict) -> dict:
    all_technologies = github_knowledge.get("all_technologies", [])
    technology_depth = github_knowledge.get("technology_depth", {})
    deep_or_better_count = sum(
        1 for d in technology_depth.values() if isinstance(d, dict) and d.get("score", 0) >= DEEP_OR_BETTER_DEPTH_FLOOR
    )
    return {
        "total_distinct_technologies": len(all_technologies),
        "technologies_with_depth_data": len(technology_depth),
        "deep_or_better_count": deep_or_better_count,
    }

# --- Evidence hash ----------------------------------------------------------
def _compute_evidence_hash(evidence: list[dict]) -> str:
    """Stable hash of the all_sources skill evidence used for role_fit.
    Two refreshes with the exact same (skill, confidence) pairs hash
    identically — see _get_cached_role_fit for how this skips a
    redundant LLM call.
    """
    normalized = sorted((e["skill"], round(e.get("confidence", 0.0), 3)) for e in evidence)
    raw = json.dumps(normalized, sort_keys=True)
    return hashlib.sha256(raw.encode()).hexdigest()


# --- Cached role_fit ----------------------------------------------------------
async def _get_cached_role_fit(db: AsyncSession, user_id, evidence_hash: str) -> list[dict] | None:
    """The previous snapshot's role_fit, if its evidence hash matches today's
    all-sources evidence. Only the newest snapshot not flagged invalid is read: a
    rating flagged as bad must not be reused.
    """
    result = await db.execute(
        select(EngineeringIdentity)
        .where(EngineeringIdentity.user_id == user_id)
        .where(EngineeringIdentity.is_invalidated.is_(False))
        .order_by(EngineeringIdentity.created_at.desc())
        .limit(1)
    )
    row = result.scalar_one_or_none()
    if row is None or not isinstance(row.facts_json, dict):
        return None
    if row.facts_json.get("role_fit_evidence_hash") != evidence_hash:
        return None
    cached = row.facts_json.get("role_fit")
    if not isinstance(cached, list) or not cached:
        return None
    # Older snapshots stored a failed call as five ratings of 1, each with this text.
    if any("temporarily unavailable" in (r.get("rationale") or "") for r in cached):
        return None
    return cached


# --- Build identity facts -----------------------------------------------------
async def build_identity_facts(db: AsyncSession, user_id) -> IdentityFacts:
    top_skills = await _get_top_skills(db, user_id)

    # Compute coverage gaps and timeline plausibility notes first
    latest_resume = await _get_latest_resume(db, user_id)
    coverage_gaps: dict = {}
    timeline_plausibility_notes: list[dict] = []
    if latest_resume is not None:
        coverage_gaps = await analyze_cross_source_coverage(db, user_id, latest_resume.id)
        timeline_plausibility_notes = coverage_gaps.get("timeline_plausibility_notes", [])

    claim_risk_details = await get_claim_risk_details(db, user_id)

    # The evidence role fit is judged on, and its hash
    all_sources_evidence = await build_scoped_skill_evidence(db, user_id, source_types=None)
    evidence_hash = _compute_evidence_hash(all_sources_evidence)

    cached_role_fit = await _get_cached_role_fit(db, user_id, evidence_hash)
    if cached_role_fit is not None:
        role_fit = cached_role_fit
    else:
        role_fit_results = await get_role_fit(all_sources_evidence, scope="all_sources")
        role_fit = [r.model_dump() for r in role_fit_results]

    resume_analysis = await _get_latest_resume_analysis(db, user_id)
    resume_score = resume_analysis.get("overall_score") if resume_analysis else None
    resume_grade = resume_analysis.get("grade") if resume_analysis else None

    github_knowledge = await build_github_knowledge_object(db, user_id) or {}
    engineering_snapshot = await compute_engineering_snapshot(db, user_id)

    github_summary = github_knowledge.get("summary", {})
    github_progress = github_knowledge.get("progress", {})
    architecture_maturity = github_knowledge.get("architecture_maturity", {})

    technology_depth = github_knowledge.get("technology_depth", {})
    technology_depth_highlights = sorted(
        [{"technology": tech, **data} for tech, data in technology_depth.items()],
        key=lambda d: d.get("score", 0),
        reverse=True,
    )[:MAX_TECH_DEPTH_HIGHLIGHTS]
    technology_breadth = _build_technology_breadth(github_knowledge)

    leetcode_knowledge = await build_leetcode_knowledge_object(
        db, user_id, github_knowledge=github_knowledge, engineering_snapshot=engineering_snapshot,
    ) or {}
    leetcode_summary = leetcode_knowledge.get("leetcode_summary", {})
    leetcode_topic_mastery = leetcode_knowledge.get("topic_mastery", [])

    engineering_quadrant = None
    company_readiness: list[dict] = []
    if engineering_snapshot is not None:
        engineering_quadrant = {
            "leetcode_score": engineering_snapshot["leetcode_score"],
            "github_score": engineering_snapshot["github_score"],
            "quadrant_label": engineering_snapshot["quadrant_label"],
            "description": engineering_snapshot["description"],
        }
        company_readiness = engineering_snapshot.get("company_readiness", [])[:MAX_COMPANY_READINESS_ENTRIES]

    active_goals = await _get_active_goals(db, user_id)
    recent_job_matches = await _get_recent_job_matches(db, user_id)
    profile = await build_profile_facts(db, user_id)

    source_freshness = await compute_source_freshness(db, user_id)
    evidence_coverage = compute_evidence_coverage(source_freshness)


    return IdentityFacts(
        top_skills=top_skills,
        role_fit=role_fit,
        role_fit_evidence_hash=evidence_hash,
        resume_score=resume_score,
        resume_grade=resume_grade,
        github_summary=github_summary,
        github_progress=github_progress,
        architecture_maturity=architecture_maturity,
        technology_depth_highlights=technology_depth_highlights,
        technology_breadth=technology_breadth,
        leetcode_summary=leetcode_summary,
        leetcode_topic_mastery=leetcode_topic_mastery,
        engineering_quadrant=engineering_quadrant,
        company_readiness=company_readiness,
        coverage_gaps={k: v for k, v in coverage_gaps.items() if k != "timeline_plausibility_notes"},
        timeline_plausibility_notes=timeline_plausibility_notes,
        active_goals=active_goals,
        recent_job_matches=recent_job_matches,
        claim_risk_details=claim_risk_details,
        source_freshness=source_freshness,
        evidence_coverage=evidence_coverage,
        profile=profile,
        # portfolio_narrative=portfolio_narrative,
    )