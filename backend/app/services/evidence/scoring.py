"""How skill evidence becomes a confidence number and a label.

The single place that owns:
  * the per-source evidence weights and the confidence cap
  * recency decay (older evidence counts for less)
  * the corroboration bonus (independent source types back each other up)
  * the score -> label cutoffs (high / medium / low, and the skill-gap
    have / partial / missing vocabulary built on the same cutoffs)

Nothing else hardcodes a confidence cutoff or weight.
"""
from datetime import datetime, timezone

# ---------------------------------------------------------------- weights
WEIGHTS = {
    "project": 0.35,
    "github": 0.30,
    "experience": 0.25,
    "certificate": 0.15,
    "leetcode_tag": 0.10,
    # A LinkedIn mention is self-reported with nothing behind it (a project,
    # repository or bullet is itself evidence), so it weighs less than they do.
    "linkedin": 0.20,
}
CONFIDENCE_CAP = 0.97

# LeetCode practice toward "data structures" and "algorithms". Unlike a single
# tag, sustained practice across topics is direct proof of these, so it can
# meet the requirement on its own: (problems solved, topics covered, weight),
# best tier first. Below every tier it is weak evidence.
PRACTICE_TIERS: list[tuple[int, int, float]] = [
    (100, 5, 0.75),  # counts as having the skill
    (30, 3, 0.45),   # counts as partial
]
WEAK_PRACTICE_WEIGHT = 0.15

STACK_ONLY_MULTIPLIER = 0.55

# Two mentions that only name a skill in a stack (0.35 x 0.55 each) can add up
# to more than one verified repository, though they are one kind of source
# repeated. This small bonus rewards two or more different kinds of source, and
# never repeats of one.
CORROBORATION_BONUS_MULTIPLIER = 1.15
MIN_DISTINCT_SOURCE_TYPES_FOR_BONUS = 2


def practice_weight(problems: int, topics: int) -> float:
    """Evidence weight for coding practice; 0 when there is none."""
    if problems <= 0:
        return 0.0
    for min_problems, min_topics, weight in PRACTICE_TIERS:
        if problems >= min_problems and topics >= min_topics:
            return weight
    return WEAK_PRACTICE_WEIGHT


def compute_skill_confidence(evidence_weights: list[float]) -> float:
    return min(sum(evidence_weights), CONFIDENCE_CAP)


def compute_corroboration_count(evidence_rows: list) -> int:
    """Number of DISTINCT source TYPES backing a skill (e.g. project +
    github_repo = 2). This is a DIFFERENT signal from confidence: two
    stack-only resume mentions of the same skill still count as
    corroboration_count=1 (same source type twice), while one project
    mention + one verified GitHub repo counts as 2 — genuinely
    independent, stronger evidence.
    """
    return len({getattr(e, "source_type", None) for e in evidence_rows} - {None})


def compute_decayed_skill_confidence(evidence_rows: list) -> float:
    """Like compute_skill_confidence but weighted by age, for saved SkillEvidence
    rows, with the bonus for two or more kinds of source.
    """
    decayed_weights = [e.weight * decay_multiplier(getattr(e, "created_at", None)) for e in evidence_rows]
    base = compute_skill_confidence(decayed_weights)

    if compute_corroboration_count(evidence_rows) >= MIN_DISTINCT_SOURCE_TYPES_FOR_BONUS:
        base = min(base * CORROBORATION_BONUS_MULTIPLIER, CONFIDENCE_CAP)

    return base


# ------------------------------------------------------------ recency decay
# Evidence loses weight with age, so that a bullet from years ago with nothing
# since doesn't read as fully confident.
# (days_old_ceiling, weight_multiplier)
DECAY_STEPS: list[tuple[int, float]] = [
    (90, 1.0),   # fresh — full weight
    (180, 0.85),
    (365, 0.65),
    (730, 0.50),  # 1-2 years stale
]
FLOOR_MULTIPLIER = 0.35  # evidence never fully disappears — it was real once,
                          # but past ~2 years it should read as materially
                          # weaker than recent evidence rather than plateauing
                          # at a static floor forever.


def decay_multiplier(created_at: datetime | None) -> float:
    if created_at is None:
        return 1.0  # no timestamp: treated as fresh rather than penalized
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    days_old = (datetime.now(timezone.utc) - created_at).days
    for ceiling, multiplier in DECAY_STEPS:
        if days_old <= ceiling:
            return multiplier
    return FLOOR_MULTIPLIER


# ----------------------------------------------------------------- labels
# (floor, label), descending order — label applies once score >= floor.
CONFIDENCE_BUCKETS: list[tuple[float, str]] = [
    (0.6, "high"),
    (0.3, "medium"),
    (0.0, "low"),
]

# Skill-gap vocabulary (have/partial/missing) maps onto the SAME floors
# as CONFIDENCE_BUCKETS — a "high" confidence skill is always a "have"
# skill and a "low" one is always "missing". No separate cutoffs exist
# anywhere else in the codebase after this fix.
GAP_ANALYSIS_LABELS: dict[str, str] = {"high": "have", "medium": "partial", "low": "missing"}


def label_for_confidence(score: float) -> str:
    for floor, label in CONFIDENCE_BUCKETS:
        if score >= floor:
            return label
    return CONFIDENCE_BUCKETS[-1][1]


def gap_label_for_confidence(score: float) -> str:
    return GAP_ANALYSIS_LABELS[label_for_confidence(score)]


def medium_floor() -> float:
    """The 'medium' floor — resume/review.py's REVIEW_THRESHOLD and the
    skill-gap 'missing' cutoff must both equal this. Exposed as a function
    (rather than relying on callers to index CONFIDENCE_BUCKETS directly)
    so the intent is explicit at each call site."""
    return next(floor for floor, label in CONFIDENCE_BUCKETS if label == "medium")
