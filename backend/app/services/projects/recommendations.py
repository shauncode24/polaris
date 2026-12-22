"""What would improve each project most: rules over the verified repository
analysis, ranked by the score points each would add.
"""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.github_analysis import GithubProjectAnalysis
from app.schemas.projects.projects import RecommendationItem
from app.services.projects.overview import build_projects_overview

RAG_CAPABILITY_HINTS = {"rag", "vector search", "ai integration"}

# Impact constants mirror the EXACT point values awarded by score_repository()
# in github_scoring.py — keep in sync with github_insights._IMPACT_* constants:
#   documentation: has_readme -> +10 pts  (score_repository: documentation += 10.0)
#   engineering:   has_tests  -> +12 pts  (score_repository: engineering += 12.0)
#   engineering:   has_ci     -> +8 pts   (score_repository: engineering += 8.0)
IMPACT_MISSING_README = 10
IMPACT_MISSING_TESTS = 12
IMPACT_MISSING_CI = 8
IMPACT_CLAIM_RISK = 10
IMPACT_STALE_HIGH_QUALITY = 6
IMPACT_RETIRE_STALE_LOW_QUALITY = 3
IMPACT_CONNECT_REPO = 6
IMPACT_RAG_BENCHMARK = 4
IMPACT_THIN_DESCRIPTION = 4


def _has_capability(project, keywords: set[str]) -> bool:
    lowered = {c.lower() for c in project.capabilities}
    return any(any(k in c for k in keywords) for c in lowered)


async def build_project_recommendations(db: AsyncSession, user_id, overview=None) -> list[RecommendationItem]:
    overview = overview or await build_projects_overview(db, user_id)

    analysis_result = await db.execute(
        select(GithubProjectAnalysis).where(GithubProjectAnalysis.user_id == user_id)
    )
    analysis_by_repo_name = {a.repo_name: a for a in analysis_result.scalars().all()}

    items: list[RecommendationItem] = []

    for project in overview.projects:
        def suggest(text: str, impact: int, project_id: str = project.id) -> None:
            items.append(RecommendationItem(text=text, impact=impact, project_id=project_id))

        matched = analysis_by_repo_name.get(project.matched_repo_name) if project.matched_repo_name else None

        if matched is not None:
            # Verified data only, never the resume's stack list.
            if not matched.has_tests:
                suggest(f"Add automated tests to {project.name}", IMPACT_MISSING_TESTS)
            if not matched.has_ci:
                suggest(f"Add CI to {project.name}", IMPACT_MISSING_CI)
            if not matched.has_readme:
                suggest(f"Write a README for {project.name}", IMPACT_MISSING_README)
        else:
            # No verified repo match — fall back to the resume-parsed
            # stack, a much weaker signal but still better than nothing.
            stack_lower = {s.lower() for s in project.stack}
            if "testing" not in stack_lower and not _has_capability(project, {"testing"}):
                suggest(f"Add a test suite to {project.name}", IMPACT_MISSING_TESTS // 2)

        if len(project.description or "") < 60:
            suggest(f"Say more about {project.name}: what it does, and what you did", IMPACT_THIN_DESCRIPTION)

        stack_lower = {s.lower() for s in project.stack}
        if _has_capability(project, RAG_CAPABILITY_HINTS) or "rag" in stack_lower:
            suggest(f"Benchmark the {project.name} retrieval path", IMPACT_RAG_BENCHMARK)

        if not project.has_repo:
            suggest(f"Connect {project.name} to a GitHub repository", IMPACT_CONNECT_REPO)

        if project.claim_risk in ("high", "medium"):
            suggest(f"Check what your resume says about {project.name} against its code", IMPACT_CLAIM_RISK)

        if project.abandonment_status == "resume_it":
            suggest(f"Go back to {project.name}: it is good work that has gone quiet", IMPACT_STALE_HIGH_QUALITY)
        elif project.abandonment_status == "retire_it":
            suggest(f"Archive {project.name}, or leave it off your resume", IMPACT_RETIRE_STALE_LOW_QUALITY)

    return sorted(items, key=lambda item: item.impact, reverse=True)
