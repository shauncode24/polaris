# backend/app/services/interview/grounding.py
"""Grounding checks for the interview agent, with no model. Two passes:

  validate_plan()    on the structured AnswerPlan, before any prose exists.
                     This one decides: response_generation.py rejects a
                     failing plan, re-plans once, then reports insufficient
                     context.
  validate_answer()  on the finished prose, as a second line of defence: prose
                     could still phrase a claim the plan didn't make. It reads
                     the whole text, not just "stories_used".

Both use the same detection helpers, so what counts as real is the same in
each.
"""
import re

from app.schemas.interview.interview_response import AnswerPlan, GroundingReport, InterviewLLMOutput
from app.services.resume.analysis.shared_signals import METRIC_PATTERN


def _real_story_names(context: dict) -> set[str]:
    """Every real, literal name the model was allowed to cite as a
    'story used' — project names, "{role} at {company}" experience
    labels, and github repo names. Built fresh from the same profile
    dict handed to the LLM, so this can never drift from what was
    actually real input.
    """
    profile = context.get("profile", {})
    names: set[str] = set()
    for p in profile.get("projects", []):
        if p.get("name"):
            names.add(p["name"])
    for e in profile.get("experiences", []):
        if e.get("label"):
            names.add(e["label"])
        if e.get("role") and e.get("company"):
            names.add(f"{e['role']} at {e['company']}")
        if e.get("company"):
            names.add(e["company"])
    for r in profile.get("github_repos", []):
        if r.get("name"):
            names.add(r["name"])
    return names


def _evidence_text_blob(context: dict) -> str:
    """Concatenation of every real text/number field the model could
    have drawn a genuine numeric claim from — bullets, descriptions,
    LeetCode/GitHub stats — used only as a substring search corpus for
    numeric-claim verification, never parsed structurally.
    """
    profile = context.get("profile", {})
    parts: list[str] = []
    for p in profile.get("projects", []):
        parts.append(p.get("description") or "")
    for e in profile.get("experiences", []):
        parts.extend(e.get("bullets") or [])
    for edu in profile.get("education", []):
        parts.extend(edu.get("details") or [])
    for r in profile.get("github_repos", []):
        parts.append(str(r.get("quality_score", "")))
        parts.append(str(r.get("activity_score", "")))
        parts.append(str(r.get("commit_hygiene_score", "")))
    lc = profile.get("leetcode_evidence") or {}
    for key in ("total_solved", "easy", "medium", "hard"):
        if lc.get(key) is not None:
            parts.append(str(lc[key]))
    return " ".join(parts)


def _flagged_project_names(context: dict) -> set[str]:
    identity = context.get("identity") or {}
    return {
        d.get("project") for d in identity.get("claim_risk_details", []) if d.get("project")
    }


# Hand-seeded literal placeholder names — exactly the ones the prompt
# itself already lists as forbidden. Extend by hand if a new common
# placeholder pattern shows up in real output.
_PLACEHOLDER_LITERALS: frozenset[str] = frozenset({
    "project alpha", "innovate solutions", "stellartech", "project phoenix",
    "nova solutions", "acme corp", "acme inc", "tech innovations",
    "global solutions", "xyz corporation",
})

_GENERIC_COMPANY_SUFFIX_RE = re.compile(
    r"\b([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?)\s(Solutions|Technologies|Systems|Innovations|Enterprises|Corp|Corporation)\b"
)

_PLACEHOLDER_PROJECT_RE = re.compile(r"\bProject\s+(Alpha|Beta|Phoenix|X|One|Nova)\b", re.IGNORECASE)


def _scan_prose_for_placeholder_entities(text: str, real_names: set[str]) -> list[str]:
    if not text:
        return []

    lowered = text.lower()
    real_names_lower = {n.lower() for n in real_names}
    flagged: list[str] = []

    for literal in _PLACEHOLDER_LITERALS:
        if literal in lowered and literal not in real_names_lower:
            flagged.append(literal.title())

    for match in _GENERIC_COMPANY_SUFFIX_RE.finditer(text):
        candidate = match.group(0)
        if candidate.lower() not in real_names_lower:
            flagged.append(candidate)

    for match in _PLACEHOLDER_PROJECT_RE.finditer(text):
        candidate = match.group(0)
        if candidate.lower() not in real_names_lower:
            flagged.append(candidate)

    seen: set[str] = set()
    deduped: list[str] = []
    for f in flagged:
        if f.lower() not in seen:
            seen.add(f.lower())
            deduped.append(f)
    return deduped


def _dedupe(items: list[str]) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for c in items:
        if c not in seen:
            seen.add(c)
            out.append(c)
    return out


def validate_plan(plan: AnswerPlan, context: dict) -> GroundingReport:
    """The check that decides. A plan fails when it cites a story or evidence that
    isn't in the profile, or its text holds a known made-up-name pattern.
    response_generation.py then re-plans once and gives up with
    insufficient_context: prose is never written from a failing plan.
    """
    real_names = _real_story_names(context)
    evidence_blob = _evidence_text_blob(context)
    unverifiable: list[str] = []

    for story in plan.stories_used:
        if story not in real_names:
            unverifiable.append(f"story reference '{story}' not found in real profile data")

    for cite in plan.cited_evidence:
        if cite.source not in real_names:
            unverifiable.append(f"cited source '{cite.source}' not found in real profile data")

    plan_text = " ".join(
        [s.content for s in plan.sections] + [c.fact for c in plan.cited_evidence]
    )
    for match in METRIC_PATTERN.finditer(plan_text):
        number_str = match.group(0).strip()
        if number_str and number_str not in evidence_blob:
            unverifiable.append(number_str)

    flagged = _flagged_project_names(context)
    uses_flagged_project = any(story in flagged for story in plan.stories_used)

    fabricated = _scan_prose_for_placeholder_entities(plan_text, real_names)

    return GroundingReport(
        unverifiable_claims=_dedupe(unverifiable),
        uses_flagged_project=uses_flagged_project,
        possible_fabricated_entities=fabricated,
    )


def validate_answer(parsed: InterviewLLMOutput, context: dict) -> GroundingReport:
    """Post-prose defensive scan — runs after a successful prose parse
    in response_generation.py. By this point the underlying plan has
    already cleared validate_plan(), so this is purely advisory
    (nothing blocks or regenerates on it); it exists to catch a fact
    prose generation might have distorted in restyling, independent of
    what the plan itself said. Never mutates parsed.answer/answer_short.
    """
    unverifiable: list[str] = []

    evidence_blob = _evidence_text_blob(context)
    for match in METRIC_PATTERN.finditer(parsed.answer or ""):
        number_str = match.group(0).strip()
        if number_str and number_str not in evidence_blob:
            unverifiable.append(number_str)

    real_names = _real_story_names(context)
    for story in parsed.stories_used:
        if story not in real_names:
            unverifiable.append(f"story reference '{story}' not found in real profile data")

    flagged = _flagged_project_names(context)
    uses_flagged_project = any(story in flagged for story in parsed.stories_used)

    fabricated = _scan_prose_for_placeholder_entities(parsed.answer or "", real_names)

    return GroundingReport(
        unverifiable_claims=_dedupe(unverifiable),
        uses_flagged_project=uses_flagged_project,
        possible_fabricated_entities=fabricated,
    )


_OWNERSHIP_WORDS = [
    "led", "lead", "sole", "solely", "alone", "single-handedly", "owned",
    "responsible for", "in charge of", "spearheaded", "one of", "team of",
    "co-", "with a team", "with the team",
]


def looks_like_durable_correction(correction: str) -> bool:
    """Whether a correction seems to fix a lasting fact (role, ownership, scope)
    rather than style, to decide whether POST /interview/correct suggests an
    action. Deliberately conservative: missing one only means no suggestion.
    """
    lowered = (correction or "").lower()
    return any(word in lowered for word in _OWNERSHIP_WORDS)