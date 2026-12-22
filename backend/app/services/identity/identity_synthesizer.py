import json
import logging
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.llm import Prompt, llm_json
from app.models.inference import EngineeringIdentity
from app.prompts.identity.identity_synthesis import IDENTITY_SYNTHESIS_SYSTEM_PROMPT
from app.schemas.identity.engineering_identity import (
    EngineeringIdentityReport,
    IdentityFacts,
    IdentityLLMOutput,
    NarrativeClaim,
)
from app.services.identity.identity_builder import build_identity_facts
from app.services.projects.linking import normalize_name

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------
# LLM payload slimming
#
# The full IdentityFacts, with project, repo and experience names, is what is
# saved, returned by the API and read by the fallback narrative. These functions
# build a smaller copy for the synthesis call only.
#
# `top_skills[].sources` and `coverage_gaps.*.repos` and `.certs` repeat the same
# names many times over for a profile with many repos. The prompt never cites
# them (it reasons over `confidence` and `corroboration_count`), and the repeated
# text can exceed the provider's request size limit (HTTP 413) even when the
# token count looks modest. `role_fit_evidence_hash` is only a cache key, and
# `technology_depth_highlights[].breakdown` isn't cited, so both are dropped too.
# ---------------------------------------------------------------------

def _summarize_sources(sources: list[str]) -> dict:
    """Collapses a per-skill evidence source list ("Project: Campus
    Intel", "GitHub: Attendance-Tracker", ...) into counts by source
    type, instead of sending every individual label. Deduplicates
    near-identical labels first (e.g. "Project: Campus Intel" and
    "Project: Project 1: Campus Intel" refer to the same underlying
    project — a side effect of resume re-uploads creating duplicate
    Project rows) using the same normalize_name() the Projects module
    already uses for exactly this kind of dedup.
    """
    deduped: set[tuple[str, str]] = set()
    type_counts: dict[str, int] = {}
    for s in sources:
        prefix, _, rest = s.partition(":")
        prefix = prefix.strip()
        key = normalize_name(rest) if rest.strip() else s
        dedup_key = (prefix, key)
        if dedup_key in deduped:
            continue
        deduped.add(dedup_key)
        type_counts[prefix] = type_counts.get(prefix, 0) + 1
    return {"source_count": len(deduped), "source_types": type_counts}


def _slim_top_skills(top_skills: list[dict]) -> list[dict]:
    slimmed = []
    for s in top_skills:
        entry = {
            "skill": s["skill"],
            "confidence": s["confidence"],
            "corroboration_count": s.get("corroboration_count", 0),
        }
        # Only include raw_confidence/confidence_flags when a real
        # discount was actually applied — omitting them when there's
        # nothing to explain is itself a size saving across a profile
        # where most skills have no flags.
        if s.get("confidence_flags"):
            entry["raw_confidence"] = s.get("raw_confidence", entry["confidence"])
            entry["confidence_flags"] = s["confidence_flags"]
        entry.update(_summarize_sources(s.get("sources", [])))
        slimmed.append(entry)
    return slimmed


def _slim_technology_depth(highlights: list[dict]) -> list[dict]:
    return [
        {
            "technology": h.get("technology"),
            "score": h.get("score"),
            "label": h.get("label"),
            "repo_count": h.get("repo_count"),
        }
        for h in highlights
    ]


def _slim_coverage_gaps(coverage_gaps: dict) -> dict:
    """github_gaps/certificate_gaps each repeat a "repos"/"certs" name
    list that's already summarized in that same entry's "reason" text
    (e.g. "Evidenced in your GitHub repo 'api-beginner, ...'") — the
    raw array is redundant with the sentence right next to it. Replaced
    with a count. leetcode_gaps and project_suggestions carry no such
    per-entry name lists and are left untouched.
    """
    slimmed = dict(coverage_gaps)

    github_gaps = slimmed.get("github_gaps")
    if github_gaps:
        slimmed["github_gaps"] = [
            {"skill": g.get("skill"), "reason": g.get("reason"), "repo_count": len(g.get("repos", []))}
            for g in github_gaps
        ]

    certificate_gaps = slimmed.get("certificate_gaps")
    if certificate_gaps:
        slimmed["certificate_gaps"] = [
            {"skill": g.get("skill"), "reason": g.get("reason"), "cert_count": len(g.get("certs", []))}
            for g in certificate_gaps
        ]

    return slimmed


def _build_synthesis_payload(facts: IdentityFacts) -> dict:
    """The JSON actually sent to the synthesis LLM call — a reduced
    projection of IdentityFacts, never a substitute for it. See the
    module-level comment above for what's cut and why.
    """
    dumped = facts.model_dump(mode="json")
    dumped.pop("role_fit_evidence_hash", None)
    dumped["top_skills"] = _slim_top_skills(dumped.get("top_skills", []))
    dumped["technology_depth_highlights"] = _slim_technology_depth(
        dumped.get("technology_depth_highlights", [])
    )
    dumped["coverage_gaps"] = _slim_coverage_gaps(dumped.get("coverage_gaps", {}))
    return dumped


SOURCE_NAMES = {
    "resume": "Resume", "github": "GitHub", "leetcode": "LeetCode",
    "claim_audit": "Claims check", "job_descriptions": "Compared jobs",
}


def _count(n: int, noun: str) -> str:
    return f"{n} {noun}{'' if n == 1 else 's'}"


def _listed(names: list[str]) -> str:
    more = len(names) - 4
    return ", ".join(names[:4]) + (f" and {more} more" if more > 0 else "")


def _skill_name(skill: str) -> str:
    return skill.replace("_", " ").title()


def _fact_claim(statement: str, grounded_in: str) -> NarrativeClaim:
    return NarrativeClaim(statement=statement, kind="fact", grounded_in=grounded_in)


def _fallback_freshness_note(facts: IdentityFacts) -> str:
    stale_or_missing = [
        source for source, info in facts.source_freshness.items()
        if not info.get("connected") or info.get("is_stale")
    ]
    if not stale_or_missing:
        return "All connected sources are fresh." if facts.source_freshness else ""

    parts = []
    for source in stale_or_missing:
        info = facts.source_freshness[source]
        if not info.get("connected"):
            parts.append(f"{SOURCE_NAMES.get(source, source)} hasn't been added")
        else:
            parts.append(f"{SOURCE_NAMES.get(source, source)} is {info.get('age_days')} days old")
    return "Note: " + "; ".join(parts) + "."


def _fallback_narrative(facts: IdentityFacts) -> IdentityLLMOutput:
    top_names = [_skill_name(s.skill) for s in facts.top_skills[:4]]
    best_role = max(facts.role_fit, key=lambda r: r.rating, default=None)
    if best_role and best_role.rating < 2:
        best_role = None  # nothing fits yet

    summary_parts = []
    if best_role:
        summary_parts.append(
            f"Your strongest evidenced fit is {best_role.role} (rated {best_role.rating}/5)."
        )
    if top_names:
        summary_parts.append(f"Your most-evidenced skills are {', '.join(top_names)}.")
    if facts.resume_score is not None:
        summary_parts.append(f"Resume score is currently {facts.resume_score}/100.")

    strongest_signals = [
        _fact_claim(
            f"{_skill_name(s.skill)} is one of your best-evidenced skills.",
            f"{round(s.confidence * 100)}% confidence, from {_count(s.corroboration_count, 'kind')} of evidence",
        )
        for s in facts.top_skills[:4]
    ]

    gaps: list[NarrativeClaim] = []
    if facts.coverage_gaps.get("github_gaps"):
        gaps.append(_fact_claim(
            f"{_count(len(facts.coverage_gaps['github_gaps']), 'skill')} shown on your GitHub, but not on your resume.",
            _listed([_skill_name(g["skill"]) for g in facts.coverage_gaps["github_gaps"]]),
        ))
    if facts.timeline_plausibility_notes:
        gaps.append(_fact_claim(
            f"{_count(len(facts.timeline_plausibility_notes), 'date')} on your resume to check.",
            "Dates on your resume compared with each other",
        ))
    if facts.claim_risk_details:
        gaps.append(_fact_claim(
            f"{_count(len(facts.claim_risk_details), 'project')} with resume claims the code doesn't back up.",
            _listed([c["project"] for c in facts.claim_risk_details]),
        ))
    if facts.evidence_coverage.get("missing_sources", 0) > 0:
        gaps.append(_fact_claim(
            f"{_count(facts.evidence_coverage['missing_sources'], 'source')} of evidence not added yet.",
            _listed([SOURCE_NAMES.get(k, k) for k, info in facts.source_freshness.items() if not info.get("connected")]),
        ))
    if facts.portfolio_narrative and not facts.portfolio_narrative.analysis_degraded:
        gaps.append(_fact_claim(
            facts.portfolio_narrative.biggest_weakness, "Your project summary",
        ))

    return IdentityLLMOutput(
        headline=best_role.role if best_role else "Engineering profile",
        summary=" ".join(summary_parts) or "Not enough evidence yet to summarize your profile.",
        strongest_signals=strongest_signals,
        biggest_gaps=gaps,
        contradictions=[
            f"{c['project']}: {c['headline']}" for c in facts.claim_risk_details[:2]
        ],
        recommended_focus=(
            "Sync GitHub and LeetCode, then re-run this once more evidence exists."
            if not top_names else ""
        ),
        freshness_note=_fallback_freshness_note(facts),
    )


def _validate_claims(claims: list[NarrativeClaim]) -> list[NarrativeClaim]:
    """Never trust the model's own "kind" labeling blindly — same
    defensive pattern applied everywhere else in this codebase (e.g.
    claim_audit's risk_level being overwritten with the deterministic
    fact, gap_analysis filtering priority_order to real skill names). A
    claim tagged "fact" with no real citation is, by definition, not
    grounded — downgrade it to "interpretation" rather than let an
    ungrounded "fact" label reach the user.
    """
    validated = []
    for claim in claims:
        if claim.kind == "fact" and not claim.grounded_in.strip():
            claim = NarrativeClaim(statement=claim.statement, kind="interpretation", grounded_in="")
        validated.append(claim)
    return validated


def _row_to_report(row: EngineeringIdentity) -> EngineeringIdentityReport:
    return EngineeringIdentityReport(
        id=row.id,
        facts=IdentityFacts.model_validate(row.facts_json),
        narrative=IdentityLLMOutput.model_validate(row.narrative_json),
        generated_at=row.created_at,
        analysis_degraded=row.analysis_degraded,
        source_event=row.source_event,
        is_invalidated=row.is_invalidated,
        invalidated_reason=row.invalidated_reason,
        invalidated_at=row.invalidated_at,
    )


async def generate_engineering_identity(
    db: AsyncSession, user_id, source_event: str = "manual_refresh"
) -> EngineeringIdentityReport:
    """`source_event` records why this snapshot exists. Automatic refreshes
    (identity_refresh.py) pass the event's name; POST /identity/refresh keeps the
    default, "manual_refresh".
    """
    # The snapshot is dated by when its facts were read: a change made after
    # this isn't in it.
    read_at = datetime.now(timezone.utc)
    facts = await build_identity_facts(db, user_id)

    llm_payload = _build_synthesis_payload(facts)
    logger.debug(
        "Requesting Engineering Identity synthesis from LLM (payload ~%d chars, full facts ~%d chars)...",
        len(json.dumps(llm_payload)), len(json.dumps(facts.model_dump(mode="json"))),
    )
    reply = await llm_json(
        Prompt(IDENTITY_SYNTHESIS_SYSTEM_PROMPT, llm_payload), IdentityLLMOutput,
        lambda: _fallback_narrative(facts), label="identity_synthesis", temperature=0.3,
        expect=("headline", "summary", "strongest_signals", "biggest_gaps", "contradictions",
                "recommended_focus", "freshness_note"),
    )
    narrative, degraded = reply.value, reply.degraded
    if not degraded:
        narrative.strongest_signals = _validate_claims(narrative.strongest_signals)
        narrative.biggest_gaps = _validate_claims(narrative.biggest_gaps)

    report = EngineeringIdentityReport(
        facts=facts,
        narrative=narrative,
        generated_at=read_at,
        analysis_degraded=degraded,
        source_event=source_event,
    )

    row = EngineeringIdentity(
        user_id=user_id,
        facts_json=facts.model_dump(mode="json"),
        narrative_json=narrative.model_dump(mode="json"),
        analysis_degraded=degraded,
        source_event=source_event,
        created_at=report.generated_at,
    )
    db.add(row)
    await db.flush()
    report.id = row.id
    await db.commit()

    return report


async def get_latest_engineering_identity(db: AsyncSession, user_id) -> EngineeringIdentityReport | None:
    """Returns the most recent VALID (non-invalidated) snapshot. An
    invalidated row is skipped entirely rather than returned with a
    warning flag — a consumer asking "what's my current Identity"
    should never be handed something already known to be wrong; that
    row is only reachable via get_engineering_identity_history() or by
    id, for someone specifically investigating past behavior.
    """
    result = await db.execute(
        select(EngineeringIdentity)
        .where(EngineeringIdentity.user_id == user_id)
        .where(EngineeringIdentity.is_invalidated.is_(False))
        .order_by(EngineeringIdentity.created_at.desc())
        .limit(1)
    )
    row = result.scalar_one_or_none()
    return _row_to_report(row) if row else None


async def get_engineering_identity_history(
    db: AsyncSession, user_id, limit: int = 10
) -> list[EngineeringIdentityReport]:
    """Most-recent-first, INCLUDING invalidated rows (with their
    is_invalidated/invalidated_reason/invalidated_at set) — this is the
    one place a consumer can actually see "why did Identity say X three
    days ago" and whether that snapshot was later flagged as wrong.
    """
    result = await db.execute(
        select(EngineeringIdentity)
        .where(EngineeringIdentity.user_id == user_id)
        .order_by(EngineeringIdentity.created_at.desc())
        .limit(limit)
    )
    return [_row_to_report(row) for row in result.scalars().all()]


async def invalidate_engineering_identity(
    db: AsyncSession, user_id, identity_id, reason: str
) -> EngineeringIdentityReport | None:
    """Flags one saved snapshot as wrong. The row is not deleted or rewritten
    (Weekly Brief compares them) and nothing new is generated: follow with
    POST /identity/refresh for a corrected one.
    """
    result = await db.execute(
        select(EngineeringIdentity)
        .where(EngineeringIdentity.id == identity_id)
        .where(EngineeringIdentity.user_id == user_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        return None

    row.is_invalidated = True
    row.invalidated_reason = reason
    row.invalidated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(row)
    return _row_to_report(row)