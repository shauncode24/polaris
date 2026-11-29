"""The detectors shared by the resume analysis modules: one metric pattern, one
strong-verb list and one tech-keyword list, so that "does this bullet have a
metric" has one answer whoever asks. Extend them here.
"""
import re

# --- Metric detection -------------------------------------------------
# Matches: 35%, 3.5%, $50, $1.2M, $500k, 10k, 5M, 3x, 15,000, 150+
METRIC_PATTERN = re.compile(
    r"(\b\d+(\.\d+)?\s*%"
    r"|\$\s?\d[\d,\.]*[kKmMbB]?"
    r"|\b\d[\d,\.]*[kKmMbBxX]\b"
    r"|\b\d{2,}(?:,\d{3})*\b"
    r"|\b\d+\+)"
)


def has_metric(text: str) -> bool:
    return bool(METRIC_PATTERN.search(text))


# --- Strong action verbs ------------------------------------------------
STRONG_ACTION_VERBS: frozenset[str] = frozenset({
    "accelerated", "achieved", "analyzed", "architected", "automated", "built",
    "collaborated", "configured", "consolidated", "contributed", "coordinated",
    "created", "debugged", "decreased", "delivered", "deployed", "designed",
    "developed", "directed", "documented", "drove", "eliminated", "engineered",
    "enhanced", "established", "executed", "expanded", "generated", "implemented",
    "improved", "increased", "initiated", "integrated", "introduced", "investigated",
    "launched", "led", "maintained", "managed", "mentored", "migrated",
    "optimized", "orchestrated", "overhauled", "pioneered", "planned", "published",
    "rebuilt", "redesigned", "reduced", "refactored", "released", "resolved",
    "restructured", "revamped", "reviewed", "saved", "scaled", "shipped",
    "spearheaded", "streamlined", "tested", "trained", "transformed", "wrote",
})

_FIRST_WORD_RE = re.compile(r"^([A-Za-z]+)")


def opens_with_strong_verb(text: str) -> bool:
    m = _FIRST_WORD_RE.match(text.strip())
    if not m:
        return False
    return m.group(1).lower() in STRONG_ACTION_VERBS


# --- Filler / vague phrases ---------------------------------------------
FILLER_PHRASES: tuple[str, ...] = (
    "various", "multiple", "several", "many", "a lot of",
    "team player", "go-getter", "self-starter", "dynamic", "synergy",
    "passionate about", "hardworking", "detail-oriented", "results-driven",
    "fast learner", "quick learner", "out-of-the-box", "thought leader",
)


def has_filler(text: str) -> bool:
    lowered = text.lower()
    return any(f in lowered for f in FILLER_PHRASES)


# --- Tech / keyword vocabulary -------------------------------------------
# The one pool, used by analysis/keywords.py and ats_scorer_v2.py.
TECH_KEYWORD_POOL: frozenset[str] = frozenset({
    "python", "javascript", "typescript", "java", "c++", "c#", "go", "golang",
    "rust", "ruby", "php", "swift", "kotlin", "scala", "bash",
    "react", "vue", "angular", "html", "css", "next.js", "webpack", "vite",
    "tailwind",
    "node.js", "django", "fastapi", "flask", "express", "spring", "rails",
    "sql", "postgresql", "mysql", "mongodb", "redis", "elasticsearch",
    "cassandra", "sqlite", "dynamodb",
    "docker", "kubernetes", "aws", "gcp", "azure", "terraform",
    "github actions", "jenkins", "ci/cd", "linux", "ansible",
    "rest api", "graphql", "grpc", "microservices", "unit testing", "tdd", "agile",
    "git", "system design", "performance optimization", "authentication",
    "machine learning", "deep learning", "nlp", "data structures", "algorithms",
    "pytorch", "tensorflow", "scikit-learn",
    "api", "database design", "security", "version control",
})

# --- Contact-info / link detection ---------------------------------------
# One set of patterns, so every check agrees on whether a resume has an email.
EMAIL_PATTERN = re.compile(r"[\w.\-]+@[\w.\-]+\.\w+")
# 9 to 15 digits, grouped in any way by up to two spaces, dots, hyphens or
# brackets at a time. Nine, so that years ("2019-2023") and dates don't count;
# two at a time, so that "2019 - 2023 ..." doesn't either.
PHONE_PATTERN = re.compile(
    r"(?<!\w)(?<!\d\.)\+?\(?\d(?:(?:[^\S\r\n]|[.()\-\u2010-\u2013]){0,2}\d){8,14}(?!\d)"
)
LINKEDIN_PATTERN = re.compile(r"linkedin\.com/(in/)?[\w\-]+", re.IGNORECASE)
GITHUB_PATTERN = re.compile(r"github\.com/[\w\-]+", re.IGNORECASE)


def has_email(text: str) -> bool:
    return bool(EMAIL_PATTERN.search(text))


def has_phone(text: str) -> bool:
    return bool(PHONE_PATTERN.search(text))


def has_linkedin(text: str) -> bool:
    return bool(LINKEDIN_PATTERN.search(text))


def has_github(text: str) -> bool:
    return bool(GITHUB_PATTERN.search(text))