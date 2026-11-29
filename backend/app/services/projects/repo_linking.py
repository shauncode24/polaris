"""Matches repositories to projects. A name match alone would drop GitHub data
whenever names differ ("Cortex Route" and "cortex-route-gateway"), so it tries,
in order:

1. the name from the exact repo_url
2. an exact normalized name
3. a partial name match, either way round

All deterministic, with no model or embeddings.

_slugify() uses linking.normalize_name(), so the automatic display
(build_repo_lookup) and the confirm-a-link flow (linking.suggest_repo_links)
normalize names identically, including "Project N:" prefixes and parentheses.
"""

from app.services.projects.linking import normalize_name as _slugify


def repo_name_from_url(url: str | None) -> str | None:
    if not url:
        return None
    cleaned = url.rstrip("/")
    if cleaned.endswith(".git"):
        cleaned = cleaned[: -len(".git")]
    parts = cleaned.split("/")
    return parts[-1] if parts else None


def match_project_to_repo(project_name: str, project_repo_url: str | None, repo_names: list[str]) -> str | None:
    """Returns the matched repo_name, or None. `repo_names` are the real
    synced GitHub repo names for this user (GithubProjectAnalysis.repo_name
    values).
    """
    if not repo_names:
        return None

    # 1. repo_url-derived name — most reliable signal we have.
    url_repo_name = repo_name_from_url(project_repo_url)
    if url_repo_name:
        url_slug = _slugify(url_repo_name)
        for repo_name in repo_names:
            if _slugify(repo_name) == url_slug:
                return repo_name

    # 2. exact slug match on the project's own name
    project_slug = _slugify(project_name)
    if project_slug:
        for repo_name in repo_names:
            if _slugify(repo_name) == project_slug:
                return repo_name

    # 3. substring slug match, either direction — catches
    # "Cortex Route" vs "cortex-route-gateway"
    for repo_name in repo_names:
        repo_slug = _slugify(repo_name)
        if not repo_slug or not project_slug:
            continue
        if repo_slug in project_slug or project_slug in repo_slug:
            return repo_name

    return None


def build_repo_lookup(analysis_by_repo_name: dict, projects: list) -> dict:
    """project.id -> repo_name, for every project that matches a synced
    repo under any of the three tiers above or is explicitly linked.
    Computed once per overview build (repo_names list built once) instead
    of once per project.
    """
    repo_names = list(analysis_by_repo_name.keys())
    lookup: dict = {}
    for p in projects:
        # Prioritize explicit confirmed link
        if getattr(p, "github_repo_name", None) and p.github_repo_name in repo_names:
            lookup[p.id] = p.github_repo_name
            continue

        matched = match_project_to_repo(p.name, p.repo_url, repo_names)
        if matched:
            lookup[p.id] = matched
    return lookup