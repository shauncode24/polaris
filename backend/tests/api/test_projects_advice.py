"""What the Projects page advises: which project to lead with, what to improve,
and what happened lately. Real database; no model.
"""
from datetime import datetime, timedelta, timezone

import pytest

from app.models.github_analysis import GithubProjectAnalysis, PortfolioAnalysis
from app.models.inference import ProfileSnapshot
from app.models.job_intelligence import GapAnalysisResultRow
from tests.api.test_evidence import auth, run
from tests.api.test_resume_rewriting import POSTGRES, REDIS, add_job
from tests.api.test_resume_selection import add, new_user, project

NOW = datetime.now(timezone.utc)
LONG = "A double-entry ledger service that posts balanced entries for small shops."


@pytest.fixture
def user(seeded):
    return new_user()


def repo(user, name, **fields):
    return add(GithubProjectAnalysis(
        user_id=user.id, repo_name=name, category="Backend", technologies=["python"], capabilities=[],
        computed_at=NOW, **fields))


def compared(user, have, missing=()):
    job = add_job(user, [POSTGRES, REDIS])
    add(GapAnalysisResultRow(
        user_id=user.id, job_intelligence_id=job, created_at=NOW,
        report_json={"have": [{"skill": s} for s in have], "partial": [], "missing": [{"skill": s} for s in missing]},
        category_breakdown_json={"items": []}, overall_match_json={"percentage": 50}, narrative_json={}))


def get(client, user, path):
    response = client.get(f"/projects{path}", headers=auth(user.id))
    assert response.status_code == 200, response.text
    return response.json()


def test_only_skills_the_job_asks_for_make_a_project_relevant(client, user):
    compared(user, have=["postgres"], missing=["redis"])
    project(user, "Site", stack=["CSS", "React"])
    project(user, "Ledger", stack=["PostgreSQL"])

    ranked = get(client, user, "/ranking")["ranked"]

    assert [r["project_name"] for r in ranked] == ["Ledger", "Site"]
    assert ranked[0]["reasons"] == ["Shows PostgreSQL, which your latest compared job asks for"]
    assert "job" not in " ".join(ranked[1]["reasons"])


def test_showing_more_of_what_the_job_asks_for_counts_for_more(client, user):
    compared(user, have=["postgres", "redis"])
    project(user, "Half", stack=["Redis"])
    project(user, "Whole", stack=["PostgreSQL", "Redis"])

    assert [r["project_name"] for r in get(client, user, "/ranking")["ranked"]] == ["Whole", "Half"]


def test_a_project_with_a_readme_is_not_told_to_write_one(client, user):
    repo(user, "ledger", has_readme=True, has_tests=True, has_ci=True, is_active=True)
    project(user, "ledger", description="Short.", github_repo_name="ledger", repo_link_status="confirmed")

    texts = [r["text"] for r in get(client, user, "/insights")["recommendations"]]

    assert not any("README" in text for text in texts)
    assert any(text.startswith("Say more about ledger") for text in texts)


def test_every_suggestion_names_its_project_and_none_are_cut(client, user):
    made = {str(project(user, name, description=LONG)): name for name in ("One", "Two", "Three")}

    found = get(client, user, "/insights")["recommendations"]

    assert {r["project_id"] for r in found} == set(made)
    assert len(found) == 6  # tests and a repository, for each
    assert all(made[r["project_id"]] in r["text"] for r in found)


def test_a_complete_portfolio_gets_no_made_up_advice(client, user):
    repo(user, "ledger", has_readme=True, has_tests=True, has_ci=True, is_active=True)
    project(user, "ledger", description=LONG, github_repo_name="ledger", repo_link_status="confirmed")

    assert get(client, user, "/insights")["recommendations"] == []


def test_what_every_sync_repeats_is_listed_once(client, user):
    for hours in (0, 1, 2):
        at = NOW - timedelta(hours=hours)
        snapshot = add(ProfileSnapshot(user_id=user.id, taken_at=at, skills_json={}))
        add(PortfolioAnalysis(user_id=user.id, snapshot_id=snapshot, computed_at=at, technology_distribution={}, quality_metrics={},
                              observations=["ledger is your most recently active project."]))

    assert len(get(client, user, "/insights")["milestones"]) == 1


def test_a_project_without_a_description_has_no_tagline(client, user):
    project(user, "pixel-sort")

    assert get(client, user, "")["projects"][0]["tagline"] == ""
