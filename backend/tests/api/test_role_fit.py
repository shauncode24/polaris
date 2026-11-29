"""Role fit: the evidence the model is shown, and what is made of its answer.
Real database; the model is stubbed.
"""
import asyncio
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import update

from app.models.facts import Project, UserSkillOverride
from app.models.github_analysis import GithubProjectAnalysis
from app.models.inference import ProjectClaimAuditReview, SkillEvidence
from app.services.identity.role_fit import GITHUB_SOURCE_TYPES, build_scoped_skill_evidence, get_role_fit
from tests.api.confidence_seed import _skill
from tests.api.test_evidence import run
from tests.api.test_job_library import new_user
from tests.llm_stub import model  # noqa: F401 (a fixture)

ROLES = ["Backend Engineer", "Frontend Engineer", "Full Stack Engineer", "AI/ML Engineer", "DevOps / Platform"]


@pytest.fixture
def worker(seeded):
    """Python from a project and a repository, Docker from the project only."""
    user = new_user()

    async def seed(db):
        now = datetime.now(timezone.utc) - timedelta(days=10)
        project = Project(user_id=user.id, name="Ledger", stack=["python"], description="d")
        repo = GithubProjectAnalysis(
            user_id=user.id, repo_name="elsewhere", category="Backend", technologies=["python"],
            capabilities=[], computed_at=now,
        )
        db.add_all([project, repo])
        python, docker = await _skill(db, "python", "language"), await _skill(db, "docker", "devops")
        await db.flush()
        for skill, source_type, row in [(python, "project", project), (python, "github_repo", repo),
                                        (docker, "project", project)]:
            db.add(SkillEvidence(user_id=user.id, skill_id=skill.id, source_type=source_type,
                                 source_id=row.id, weight=0.35, created_at=now))
        await db.commit()
        user.project_id = project.id
    run(seed)
    return user


def evidence(user, source_types=None) -> dict:
    found = run(lambda db: build_scoped_skill_evidence(db, user.id, source_types))
    return {entry["skill"]: entry for entry in found}


def test_every_source_counts_without_a_scope(worker):
    found = evidence(worker)
    assert set(found) == {"python", "docker"}
    assert set(found["python"]) == {"skill", "confidence", "sources"}
    assert sorted(found["python"]["sources"]) == ["GitHub: elsewhere", "Project: Ledger"]
    assert found["docker"]["sources"] == ["Project: Ledger"]
    assert 0 < found["docker"]["confidence"] < found["python"]["confidence"] <= 1


def test_a_github_scope_sees_only_repository_evidence(worker):
    found = evidence(worker, GITHUB_SOURCE_TYPES)
    assert set(found) == {"python"}
    assert found["python"]["sources"] == ["GitHub: elsewhere"]
    assert found["python"]["confidence"] < evidence(worker)["python"]["confidence"]


def test_another_users_evidence_is_never_included(worker):
    theirs = evidence(new_user())  # who has one project with python, and no more
    assert set(theirs) == {"python"}
    assert theirs["python"]["sources"] == ["Project: Ledger"]


# The evidence is read as everywhere else in the app.

def change(*statements):
    async def go(db):
        for statement in statements:
            await db.execute(statement)
        await db.commit()
    run(go)


def test_a_hidden_skill_is_left_out(worker):
    async def hide(db):
        skill = await _skill(db, "docker", "devops")
        db.add(UserSkillOverride(user_id=worker.id, skill_id=skill.id, is_hidden=True))
        await db.commit()
    run(hide)
    assert set(evidence(worker)) == {"python"}


def test_a_hidden_item_stops_counting(worker):
    change(update(Project).where(Project.id == worker.project_id).values(is_hidden=True))
    found = evidence(worker)
    assert set(found) == {"python"} and found["python"]["sources"] == ["GitHub: elsewhere"]


def test_an_unsupported_claim_lowers_the_confidence(worker):
    before = evidence(worker)["docker"]["confidence"]

    async def audit(db):
        db.add(ProjectClaimAuditReview(user_id=worker.id, project_id=worker.project_id, report_json={
            "narrative": {"risk_level": "high", "headline": "No Docker"},
            "facts": {"unsupported_claims": ["docker"]},
        }))
        await db.commit()
    run(audit)

    assert evidence(worker)["docker"]["confidence"] < before


def test_the_skills_come_in_the_same_order_each_time(worker):
    found = run(lambda db: build_scoped_skill_evidence(db, worker.id))
    assert [entry["skill"] for entry in found] == ["docker", "python"]


# --- the answer --------------------------------------------------------------

SOME = [{"skill": "python", "confidence": 0.5, "sources": ["Project: Ledger"]}]


def ask(skills=SOME):
    return {r.role: r for r in asyncio.run(get_role_fit(skills, scope="all_sources"))}


def test_without_evidence_the_model_is_not_asked(model):
    answer = ask([])
    assert list(answer) == ROLES and {r.rating for r in answer.values()} == {1}
    assert model.requests == []


def test_only_the_five_roles_come_back_with_ratings_in_range(model):
    model.will({"role_fit": [
        {"role": "Backend Engineer", "rating": 9, "rationale": "python"},
        {"role": "DevOps / Platform", "rating": -2, "rationale": "none"},
        {"role": "Astronaut", "rating": 5, "rationale": "invented"},
    ]})

    answer = ask()

    assert list(answer) == ROLES
    assert (answer["Backend Engineer"].rating, answer["DevOps / Platform"].rating) == (5, 1)
    assert answer["Frontend Engineer"].rationale == "Not returned by the model for this scope."


def test_without_a_usable_answer_every_role_says_so(model):
    model.will({"wrong": 1}, {"wrong": 1})
    assert {r.rationale for r in ask().values()} == {"Role-fit narrative is temporarily unavailable."}
