import re

from app.services.resume.analysis.shared_signals import has_metric
from app.services.resume.sources import description_lines

WEAK_OPENERS = {
    "helped", "worked on", "responsible for", "assisted", "involved in",
    "tasked with", "participated in", "in charge of", "duties included",
    "worked with", "familiar with",
}

_PASSIVE_PATTERN = re.compile(r"\b(was|were|been|being|is|are)\s+\w+ed\b", re.IGNORECASE)

MIN_BULLET_LEN = 30
MAX_BULLET_LEN = 260


def _starts_with_weak_opener(text: str) -> bool:
    lowered = text.strip().lower()
    return any(lowered.startswith(opener) for opener in WEAK_OPENERS)


def analyze_bullet(text: str) -> list[dict]:
    issues: list[dict] = []
    stripped = text.strip()

    if not stripped:
        return issues

    if not has_metric(stripped):
        issues.append({
            "type": "missing_metric",
            "detail": "No quantified metric (number, %, or $) found in this bullet.",
        })

    if _starts_with_weak_opener(stripped):
        issues.append({
            "type": "weak_verb",
            "detail": "Bullet opens with a weak/passive phrase instead of a strong action verb.",
        })

    if _PASSIVE_PATTERN.search(stripped):
        issues.append({
            "type": "passive_voice",
            "detail": "Bullet appears to use passive voice.",
        })

    if len(stripped) < MIN_BULLET_LEN:
        issues.append({
            "type": "too_short",
            "detail": f"Bullet is only {len(stripped)} characters — likely lacks enough context/impact.",
        })
    elif len(stripped) > MAX_BULLET_LEN:
        issues.append({
            "type": "too_long",
            "detail": f"Bullet is {len(stripped)} characters — consider tightening it.",
        })

    return issues


def _stated(lines) -> list[tuple[int, str]]:
    """(number, text) of the lines that say something, numbered as listed."""
    return [(number, line.strip()) for number, line in enumerate(lines) if (line or "").strip()]


def _experience_bullets(experience) -> list[tuple[int, str]]:
    return _stated(experience.bullets or [])


def _project_bullets(project) -> list[tuple[int, str]]:
    return _stated(description_lines(project.description))


def bullet_texts(experiences: list, projects: list) -> list[str]:
    """Every bullet of a resume. All the resume checks read this list, so they
    agree on what there is to check.
    """
    rows = [*map(_experience_bullets, experiences), *map(_project_bullets, projects)]
    return [text for bullets in rows for _, text in bullets]


def build_bullet_units(experiences: list, projects: list) -> list[dict]:
    """The same bullets, each with where it is from."""
    sources = [
        ("exp", "experience", e, f"{e.role} at {e.company}", _experience_bullets(e)) for e in experiences
    ] + [
        ("proj", "project", p, p.name, _project_bullets(p)) for p in projects
    ]
    return [
        {
            "bullet_id": f"{prefix}_{row.id}_{number}",
            "source_type": source_type,
            "source_id": str(row.id),
            "source_label": label,
            "text": text,
            "context_stack": row.stack or [],
        }
        for prefix, source_type, row, label, bullets in sources
        for number, text in bullets
    ]
