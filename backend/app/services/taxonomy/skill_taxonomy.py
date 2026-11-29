# backend/app/services/taxonomy/skill_taxonomy.py
"""The shared skill and curriculum taxonomy, used by Job Intelligence, the skill
gap and the career planner (career_planner/curriculum.py).
"""

CATEGORY_MAP: dict[str, str] = {
    "python": "Backend Development", "fastapi": "Backend Development",
    "django": "Backend Development", "flask": "Backend Development",
    "nodejs": "Backend Development", "express": "Backend Development",
    "aspnet_core": "Backend Development", "csharp": "Backend Development",
    "ef_core": "Backend Development", "rest_api": "Backend Development",
    "graphql": "Backend Development", "grpc": "Backend Development",
    "spring_boot": "Backend Development", "java": "Backend Development",

    "react": "Frontend Development", "javascript": "Frontend Development",
    "typescript": "Frontend Development", "threejs": "Frontend Development",
    "vue": "Frontend Development", "angular": "Frontend Development",
    "html": "Frontend Development", "css": "Frontend Development",

    "postgres": "Database & Data", "sql_server": "Database & Data",
    "mongodb": "Database & Data", "redis": "Database & Data",
    "vector_search": "Database & Data", "mysql": "Database & Data",
    "sql": "Database & Data",

    "docker": "Infrastructure & DevOps", "kubernetes": "Infrastructure & DevOps",
    "terraform": "Infrastructure & DevOps", "aws": "Infrastructure & DevOps",
    "git": "Infrastructure & DevOps", "github": "Infrastructure & DevOps",
    "gitlab": "Infrastructure & DevOps",

    "microservices": "Architecture & Design",

    "langgraph": "AI/ML Engineering", "rag": "AI/ML Engineering",
    "langchain": "AI/ML Engineering", "openai": "AI/ML Engineering",
    "tensorflow": "AI/ML Engineering", "pytorch": "AI/ML Engineering",
}
DEFAULT_CATEGORY = "General Technical"

# A requirement stated as a practice ("git workflows", "design patterns",
# "SDLC") is real but isn't a product, so it has its own category and doesn't
# fall into "General Technical". A keyword rule, used only when CATEGORY_MAP
# has no match.
PROCESS_CATEGORY = "Process & Practice"

_PROCESS_KEYWORDS = [
    "git", "workflow", "pattern", "sdlc", "lifecycle", "methodology",
    "agile", "scrum", "kanban", "ci/cd", "ci_cd", "continuous integration",
    "continuous delivery", "testing", "unit test", "query", "queries",
    "script", "version control", "code review", "documentation",
    "data structures", "algorithms", "debugging", "refactoring",
]


def categorize_skill(canonical: str, raw: str = "") -> str:
    """The single entry point normalization.py should use to categorize
    a resolved (or fallback-canonicalized) skill string. Checks the real
    CATEGORY_MAP first — a known product always wins — then falls back
    to the process/practice heuristic before giving up to
    DEFAULT_CATEGORY. Kept separate from CATEGORY_MAP.get(..., DEFAULT)
    so existing callers of CATEGORY_MAP directly (skill_gap's
    category_breakdown.py) are entirely unaffected by this addition.
    """
    if canonical in CATEGORY_MAP:
        return CATEGORY_MAP[canonical]
    haystack = f"{canonical} {raw}".lower()
    if any(keyword in haystack for keyword in _PROCESS_KEYWORDS):
        return PROCESS_CATEGORY
    return DEFAULT_CATEGORY


CURRICULUM_PHASES: dict[str, tuple[str, int]] = {
    "docker": ("Foundation", 1), "git": ("Foundation", 1), "linux": ("Foundation", 1),
    "github": ("Foundation", 1), "gitlab": ("Foundation", 1),

    "python": ("Languages", 2), "javascript": ("Languages", 2),
    "typescript": ("Languages", 2), "csharp": ("Languages", 2),
    "java": ("Languages", 2), "html": ("Languages", 2), "css": ("Languages", 2),

    "postgres": ("Databases", 3), "sql_server": ("Databases", 3), "mongodb": ("Databases", 3),
    "mysql": ("Databases", 3), "sql": ("Databases", 3),

    "redis": ("Caching", 4),

    "fastapi": ("Advanced APIs", 5), "express": ("Advanced APIs", 5),
    "graphql": ("Advanced APIs", 5), "rest_api": ("Advanced APIs", 5),
    "django": ("Advanced APIs", 5), "flask": ("Advanced APIs", 5),
    "spring_boot": ("Advanced APIs", 5), "angular": ("Advanced APIs", 5),
    "react": ("Advanced APIs", 5), "vue": ("Advanced APIs", 5),

    "aws": ("Cloud & Infrastructure", 6),
    "kubernetes": ("Orchestration", 6), "terraform": ("Orchestration", 6),
    "microservices": ("Architecture", 6),

    "langgraph": ("Agent Workflows", 7), "rag": ("Agent Workflows", 7),
    "langchain": ("Agent Workflows", 7), "openai": ("Agent Workflows", 7),
}


def get_curriculum_phase(skill_name: str) -> str:
    return CURRICULUM_PHASES.get(skill_name, ("General Technical", 8))[0]


def get_curriculum_rank(skill_name: str) -> int:
    return CURRICULUM_PHASES.get(skill_name, ("General Technical", 8))[1]