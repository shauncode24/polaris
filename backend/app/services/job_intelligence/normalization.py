# backend/app/services/job_intelligence/normalization.py
"""Stage 3: gives every skill a role requires a canonical name, category and
curriculum phase, plus a clamped proficiency signal where the description
states one.

resolve_skills() was built for resumes, where a phrase like "git workflows" or
"SDLC" is rightly not a technology. In a job description it is still a
requirement, so a string it can't name is kept under a slug
(_fallback_canonicalize) and categorized as process or practice, not dropped.
"""
import re

from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.job_intelligence.job_intelligence import EnrichedSkill, ExtractedImplicitSkill, ExtractedSkillRequirement
from app.services.resume.skill_classifier import resolve_skills
from app.services.taxonomy.skill_taxonomy import categorize_skill, get_curriculum_phase

_VALID_PROFICIENCY_SIGNALS = {"good_knowledge", "hands_on", "exposure", "familiarity", "not_specified"}
_VALID_CONFIDENCE = {"low", "medium", "high"}


def _normalize_proficiency(raw: str | None) -> str:
    """Never trust the LLM's proficiency_signal string blindly — same
    defensive pattern used everywhere else in this codebase (e.g.
    role_fit.py clamping role names, gap_analysis.py filtering
    priority_order).
    """
    return raw if raw in _VALID_PROFICIENCY_SIGNALS else "not_specified"


def _normalize_confidence(raw: str | None) -> str:
    return raw if raw in _VALID_CONFIDENCE else "medium"


def _fallback_canonicalize(raw: str) -> str:
    """Used only when resolve_skills couldn't (or wouldn't) canonicalize
    a raw JD string — i.e. it decided this isn't a "real skill" by its
    own (resume-oriented) rules. Rather than dropping the requirement
    entirely, slugify it into a stable canonical form. Two JD phrasings
    of the same practice ("Git workflows" vs. "git workflow") still
    collapse to the same slug, preserving the same dedup guarantee
    resolve_skills gives for real products.
    """
    slug = re.sub(r"[^a-z0-9]+", "_", raw.strip().lower()).strip("_")
    return slug or raw.strip().lower()


async def enrich_skill_requirements(
    items: list[ExtractedSkillRequirement], requirement_type: str, db: AsyncSession
) -> list[EnrichedSkill]:
    """For required_skills / nice_to_have — items carry real, JD-quoted
    proficiency language ("good knowledge of" vs "exposure to").
    """
    if not items:
        return []

    raw_strings = [i.skill for i in items]
    resolved = await resolve_skills(set(raw_strings), db)
    proficiency_by_raw = {i.skill: _normalize_proficiency(i.proficiency_signal) for i in items}

    enriched: list[EnrichedSkill] = []
    seen_canonicals: set[str] = set()
    for item in items:
        # Not a product: kept under a slug (see the module docstring).
        canonical = resolved.get(item.skill) or _fallback_canonicalize(item.skill)
        if canonical in seen_canonicals:
            continue
        seen_canonicals.add(canonical)
        enriched.append(EnrichedSkill(
            raw=item.skill,
            canonical=canonical,
            category=categorize_skill(canonical, item.skill),
            curriculum_phase=get_curriculum_phase(canonical),
            requirement_type=requirement_type,
            proficiency_signal=proficiency_by_raw.get(item.skill, "not_specified"),
        ))
    return enriched


async def enrich_skills(
    items: list[ExtractedImplicitSkill], requirement_type: str, db: AsyncSession
) -> list[EnrichedSkill]:
    """For implicit skills. Each carries the phrase it was inferred from and a
    confidence level, not a quoted proficiency phrase, and both stay on the
    EnrichedSkill so that an inference can be told from a direct statement.
    """
    if not items:
        return []

    raw_strings = [i.skill for i in items]
    resolved = await resolve_skills(set(raw_strings), db)

    enriched: list[EnrichedSkill] = []
    seen_canonicals: set[str] = set()
    for item in items:
        canonical = resolved.get(item.skill) or _fallback_canonicalize(item.skill)
        if canonical in seen_canonicals:
            continue
        seen_canonicals.add(canonical)
        enriched.append(EnrichedSkill(
            raw=item.skill,
            canonical=canonical,
            category=categorize_skill(canonical, item.skill),
            curriculum_phase=get_curriculum_phase(canonical),
            requirement_type=requirement_type,
            evidence=item.evidence,
            confidence=_normalize_confidence(item.confidence),
        ))
    return enriched