import logging
import re
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.llm import LLMError, Prompt, llm_json
from app.models.facts import Experience, Project, Resume
from app.models.inference import ResumeReview
from app.prompts.resume.resume_review import (
    RESUME_NARRATIVE_SYSTEM_PROMPT,
    RESUME_REWRITES_SYSTEM_PROMPT,
)
from app.schemas.resume.resume_review import (
    ATSFlag,
    BulletIssue,
    BulletReview,
    LLMNarrativeOutput,
    LLMRewritesOutput,
    ResumeReviewReport,
    ResumeReviewStats,
    BulletRewriteSuggestion,
)
from app.services.resume.bullet_analysis import analyze_bullet, build_bullet_units as _build_review_units
from app.services.resume.grounding import checked_rewrite
from app.services.resume.text_sanitize import sanitize_ai_text as sanitize_ai_review_text

from app.models.inference import ProjectClaimAuditReview

logger = logging.getLogger(__name__)

class ReviewGenerationError(Exception):
    """Raised when the narrative/rewrite LLM call fails or returns
    something we can't validate. Same graceful-degradation pattern as
    InterpretationError in jobs/interpretation.py — callers fall back to
    a deterministic template instead of crashing the whole report.
    """


async def _get_latest_resume(db: AsyncSession, user_id) -> Resume | None:
    result = await db.execute(
        select(Resume).where(Resume.user_id == user_id).order_by(Resume.created_at.desc()).limit(1)
    )
    return result.scalar_one_or_none()





async def _call_narrative_llm(context: dict) -> LLMNarrativeOutput:
    logger.debug("Requesting resume review narrative...")
    # We pass context containing the first 15 flagged bullets
    # plus the total count to keep the narrative prompt token count reasonable.
    light_context = {
        "total_bullets": context["total_bullets"],
        "flagged_bullets": context["flagged_bullets"][:15],
        "ats_flags": context["ats_flags"],
    }
    try:
        reply = await llm_json(
            Prompt(RESUME_NARRATIVE_SYSTEM_PROMPT, light_context), LLMNarrativeOutput,
            label="resume_review_narrative", temperature=0.3,
            expect=("summary", "strengths", "top_priority_fixes"),
        )
    except LLMError as e:
        raise ReviewGenerationError(f"Resume review narrative LLM call failed: {e}") from e
    return reply.value


async def _call_rewrites_llm_batch(bullets_batch: list[dict]) -> list[BulletRewriteSuggestion]:
    logger.debug("Requesting resume bullet rewrites for %d bullets...", len(bullets_batch))
    try:
        reply = await llm_json(
            Prompt(RESUME_REWRITES_SYSTEM_PROMPT, bullets_batch), LLMRewritesOutput,
            label="resume_review_rewrites", expect=("rewrites",), temperature=0.3,
        )
    except LLMError as e:
        raise ReviewGenerationError(f"Resume review rewrites LLM call failed: {e}") from e
    return reply.value.rewrites


def checked_bullet_review(bullet: dict) -> dict:
    """A bullet's review as it may be shown. Applied to saved reviews too: older
    ones hold rewrites that were never checked against their bullet.
    """
    rewrite, flags = checked_rewrite(bullet.get("original", ""), bullet.get("rewrite"))
    return {**bullet, "rewrite": rewrite, "flags": flags}


async def generate_resume_review(db: AsyncSession, user_id, analysis: dict) -> ResumeReviewReport:
    """Written feedback and rewrites for the latest resume, built on its
    `analysis` (see analysis/engine.py's `current_analysis`).
    """
    resume = await _get_latest_resume(db, user_id)
    if resume is None:
        raise ValueError(
            "No uploaded resume found for this user — upload a resume via /resume/upload first."
        )

    exp_result = await db.execute(
        select(Experience).where(Experience.user_id == user_id, Experience.resume_id == resume.id)
    )
    experiences = list(exp_result.scalars().all())

    proj_result = await db.execute(
        select(Project).where(Project.user_id == user_id, Project.resume_id == resume.id)
    )
    projects = list(proj_result.scalars().all())

    # Surface any existing claim-audit risk findings for this resume's
    # projects — previously the Projects module and Resume Reviewer never
    # talked to each other despite reasoning about the same claims.
    claim_flags: list[str] = []
    if projects:
        audit_result = await db.execute(
            select(ProjectClaimAuditReview).where(
                ProjectClaimAuditReview.project_id.in_([p.id for p in projects])
            )
        )
        for row in audit_result.scalars().all():
            narrative_dict = (row.report_json or {}).get("narrative", {})
            if narrative_dict.get("risk_level") in ("high", "medium"):
                claim_flags.append(f"{narrative_dict.get('headline', 'Claim risk detected')} (project claim audit)")

    units = _build_review_units(experiences, projects)
    ats_flags = analysis.get("warnings", [])

    bullet_reviews: list[BulletReview] = []
    flagged_for_llm: list[dict] = []
    missing_metric_count = weak_verb_count = passive_voice_count = 0

    for unit in units:
        issues = analyze_bullet(unit["text"])
        for issue in issues:
            if issue["type"] == "missing_metric":
                missing_metric_count += 1
            elif issue["type"] == "weak_verb":
                weak_verb_count += 1
            elif issue["type"] == "passive_voice":
                passive_voice_count += 1

        bullet_reviews.append(BulletReview(
            bullet_id=unit["bullet_id"],
            source_type=unit["source_type"],
            source_id=unit["source_id"],
            source_label=unit["source_label"],
            original=unit["text"],
            issues=[BulletIssue(**i) for i in issues],
        ))

        if issues:
            flagged_for_llm.append({
                "bullet_id": unit["bullet_id"],
                "source_label": unit["source_label"],
                "context_stack": unit["context_stack"],
                "text": unit["text"],
                "issues": issues,
            })

    context = {
        "total_bullets": len(units),
        "flagged_bullets": flagged_for_llm,
        "ats_flags": ats_flags,
    }

    degraded = False
    narrative = None
    rewrites: list[BulletRewriteSuggestion] = []

    if flagged_for_llm:
        # 1. Generate Narrative
        try:
            narrative = await _call_narrative_llm(context)
        except ReviewGenerationError as e:
            logger.warning("Resume review narrative degraded, using fallback: %s", e)
            narrative = LLMNarrativeOutput(
                summary=(
                    f"{len(flagged_for_llm)} of {len(units)} bullets were flagged for missing metrics, "
                    f"weak openers, or passive voice. Narrative review is unavailable right now."
                ),
                strengths=[],
                top_priority_fixes=[
                    f"Bullet '{b['bullet_id']}' ({b['source_label']}): {b['issues'][0]['detail']}"
                    for b in flagged_for_llm[:4]
                ]
            )
            degraded = True

        # 2. Generate Rewrites in batches of 15
        batch_size = 15
        for i in range(0, len(flagged_for_llm), batch_size):
            batch = flagged_for_llm[i : i + batch_size]
            try:
                batch_rewrites = await _call_rewrites_llm_batch(batch)
                rewrites.extend(batch_rewrites)
            except ReviewGenerationError as e:
                logger.warning("Bullet rewrites batch failed: %s", e)
                degraded = True
                continue
    else:
        narrative = LLMNarrativeOutput(
            summary="No bullet-level issues were detected — nice work. Review the ATS flags below.",
            strengths=[],
            top_priority_fixes=[],
        )

    # Merged onto the bullets found by the rules, by id: an id the model made up
    # matches nothing. Each rewrite is checked against its bullet.
    rewrite_by_id = {r.bullet_id: r for r in rewrites}
    for br in bullet_reviews:
        match = rewrite_by_id.get(br.bullet_id)
        if match:
            br.rewrite, br.flags = checked_rewrite(br.original, match.rewrite)
            br.rewrite_rationale = match.rationale

    stats = ResumeReviewStats(
        total_bullets=len(units),
        flagged_bullets=len(flagged_for_llm),
        missing_metric_count=missing_metric_count,
        weak_verb_count=weak_verb_count,
        passive_voice_count=passive_voice_count,
    )

    report = ResumeReviewReport(
        summary=sanitize_ai_review_text(narrative.summary),
        strengths=[sanitize_ai_review_text(s) for s in narrative.strengths] if narrative.strengths else [],
        top_priority_fixes=(
            [sanitize_ai_review_text(f) for f in narrative.top_priority_fixes] if narrative.top_priority_fixes else []
        ) + claim_flags,
        bullet_reviews=bullet_reviews,
        ats_flags=[ATSFlag(**f) for f in ats_flags],
        stats=stats,
        analysis_degraded=degraded,
    )

    # Persist as an inference row only — Experience/Project rows are
    # never written to here (Phase 5's "no silent mutation" constraint).
    review_row = ResumeReview(
        user_id=user_id,
        resume_id=resume.id,
        review_json=report.model_dump(mode="json"),
        created_at=datetime.now(timezone.utc),
    )
    db.add(review_row)
    await db.flush()
    await db.commit()

    return report