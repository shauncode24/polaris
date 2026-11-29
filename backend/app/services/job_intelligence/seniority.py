# backend/app/services/job_intelligence/seniority.py
"""Stage 6: seniority. Rules first, with three guards against reading a
company's age as the candidate's experience ("125+ years of trust" is not a
Staff role):

  1. _find_plausible_years_phrase trusts a years phrase only if its own
     sentence has no history wording and the figure is plausible for a person.
  2. A title or designation ("SDE Trainee") is checked first, being more
     authoritative than any years phrase.
  3. apply_designation_override runs last, after the rules and any model
     refinement: an entry-level title always wins.
"""
import logging
import re

from app.core.llm import Prompt, llm_json
from app.prompts.job_intelligence.seniority_llm import SENIORITY_LLM_SYSTEM_PROMPT
from app.schemas.job_intelligence.job_intelligence import SeniorityLevel

logger = logging.getLogger(__name__)

MAX_PLAUSIBLE_EXPERIENCE_YEARS = 20

_LEGACY_EXCLUSION_WORDS = [
    "legacy", "founded", "since", "history", "trust", "established",
    "heritage", "anniversary", "years old", "years of excellence",
]

_ENTRY_LEVEL_SIGNALS = [
    "trainee", "intern", "new grad", "graduate trainee", "entry level", "entry-level",
]

_YEARS_RE = re.compile(r"(\d+)\s*\+?\s*(?:[-–to]{1,4}\s*(\d+))?\s*\+?\s*years?", re.IGNORECASE)

_TITLE_SIGNALS: dict[str, str] = {
    "intern": "intern",
    "trainee": "junior",
    "new grad": "junior", "junior": "junior", "associate": "junior",
    "mid-level": "mid", "mid level": "mid",
    "staff": "staff", "principal": "staff",
    "lead": "senior", "senior": "senior", "sr.": "senior", "sr ": "senior",
}

_SCOPE_WORDS: dict[str, list[str]] = {
    "staff": ["own the roadmap", "cross-team", "staff-level", "architect the"],
    "senior": ["mentor", "drive technical decisions", "own the design", "lead the"],
}

_VALID_LEVELS = {"intern", "junior", "mid", "senior", "staff", "unspecified"}
_VALID_CONFIDENCE = {"low", "medium", "high"}


def _split_sentences(raw_text: str) -> list[str]:
    return re.split(r"(?<=[.!?])\s+", raw_text)


def _find_plausible_years_phrase(raw_text: str) -> tuple[int, int, str] | None:
    """Reads sentence by sentence, so a figure is judged by its own context. Either
    of these disqualifies it:
      1. history wording in that sentence
      2. a count over MAX_PLAUSIBLE_EXPERIENCE_YEARS, which is far more likely a
         company's age that guard 1 missed
    """
    for sentence in _split_sentences(raw_text):
        match = _YEARS_RE.search(sentence)
        if not match:
            continue
        lowered_sentence = sentence.lower()
        if any(w in lowered_sentence for w in _LEGACY_EXCLUSION_WORDS):
            continue
        low = int(match.group(1))
        high = int(match.group(2)) if match.group(2) else low
        if high > MAX_PLAUSIBLE_EXPERIENCE_YEARS:
            continue
        return low, high, sentence.strip()
    return None


def detect_seniority(raw_text: str, role_title: str | None, designation: str | None = None) -> SeniorityLevel:
    lowered = raw_text.lower()
    title_lowered = " ".join(filter(None, [role_title, designation])).lower()
    evidence: list[str] = []
    level: str | None = None

    # Title/designation checked FIRST — it's the most directly
    # authoritative signal a JD gives, and must never be overridden by
    # a years-phrase read later in this same function.
    for signal, lvl in _TITLE_SIGNALS.items():
        if signal in title_lowered:
            level = lvl
            evidence.append(f"Title/designation contains '{signal}'")
            break

    years_info = _find_plausible_years_phrase(raw_text)
    if years_info is not None:
        low, high, sentence = years_info
        evidence.append(f"Years-of-experience phrase found ({low}-{high} years): \"{sentence[:80]}\"")
        if level is None:
            if high <= 1:
                level = "junior"
            elif high <= 4:
                level = "mid"
            elif high <= 8:
                level = "senior"
            else:
                level = "staff"

    if level is None:
        for lvl, words in _SCOPE_WORDS.items():
            if any(w in lowered for w in words):
                level = lvl
                evidence.append(f"Scope language matched a '{lvl}' pattern")
                break

    if level is None:
        return SeniorityLevel(level="unspecified", evidence=[], confidence="low")

    confidence = "high" if len(evidence) >= 2 else "medium"
    return SeniorityLevel(level=level, evidence=evidence, confidence=confidence)


async def refine_seniority_with_llm(raw_text: str, role_title: str | None) -> SeniorityLevel | None:
    """Only called when detect_seniority() found nothing. NEVER raises —
    any failure just means the caller keeps the deterministic
    'unspecified' result.
    """
    try:
        reply = await llm_json(
            Prompt(
                SENIORITY_LLM_SYSTEM_PROMPT, {"role_title": role_title, "job_description": raw_text},
                untrusted="a job title and description",
            ),
            dict, label="seniority", expect=("level",),
        )
        parsed_dict = reply.value

        level = parsed_dict.get("level")
        if level not in _VALID_LEVELS:
            logger.warning("Seniority LLM-assist returned invalid level '%s', discarding", level)
            return None
        if level == "unspecified":
            return None

        confidence = parsed_dict.get("confidence")
        if confidence not in _VALID_CONFIDENCE:
            confidence = "medium"

        evidence = parsed_dict.get("evidence")
        if not isinstance(evidence, list):
            evidence = []

        return SeniorityLevel(level=level, evidence=[str(e) for e in evidence][:3], confidence=confidence)
    except Exception as e:
        logger.warning("Seniority LLM-assist degraded, keeping deterministic result: %s", e)
        return None


def apply_designation_override(
    seniority: SeniorityLevel, role_title: str | None, designation: str | None
) -> SeniorityLevel:
    """The last word, after the rules and any model refinement: an entry-level title
    or designation ("Engineering Trainee") always wins, even if a years pattern or
    the model misread the text.
    """
    text_fields = " ".join(filter(None, [role_title, designation])).lower()
    if any(w in text_fields for w in _ENTRY_LEVEL_SIGNALS) and seniority.level not in ("intern", "junior"):
        return SeniorityLevel(
            level="junior",
            evidence=[f"Title/designation ('{designation or role_title}') indicates an entry-level/trainee role"],
            confidence="high",
        )
    return seniority


async def detect_seniority_with_fallback(
    raw_text: str, role_title: str | None, designation: str | None = None
) -> SeniorityLevel:
    deterministic = detect_seniority(raw_text, role_title, designation)

    if deterministic.level != "unspecified":
        result = deterministic
    else:
        refined = await refine_seniority_with_llm(raw_text, role_title)
        result = refined if refined is not None else deterministic

    return apply_designation_override(result, role_title, designation)