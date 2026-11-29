"""The AI Review of the uploaded resume, and the analysis it is built on. Real
database; the model is stubbed.
"""
import uuid
from datetime import datetime, timezone

import pytest
from sqlalchemy import select

from app.core import rate_limit
from app.core.settings import settings
from app.models.facts import Experience, Project, Resume, User
from app.models.inference import ProjectClaimAuditReview, ResumeAnalysis, ResumeReview
from tests.api.test_evidence import auth, run
from tests.api.test_job_library import new_user
from tests.llm_stub import model  # noqa: F401 (a fixture)

BULLETS = [
    "Built an API in Python that serves 4,000 requests a day",
    "Responsible for the deployment pipeline of the whole team",
]
PROJECT_LINE = "Reporting was added for monthly statements"
NARRATIVE = {"summary": "A short summary.", "strengths": ["Clear API work."], "top_priority_fixes": ["Add numbers."]}


@pytest.fixture(autouse=True)
def quiet(monkeypatch):
    async def nothing(*args, **kwargs):
        return None
    monkeypatch.setattr("app.api.resume.trigger_identity_refresh", nothing)


@pytest.fixture
def owner(seeded):
    user = new_user()

    async def seed(db):
        resume = Resume(user_id=user.id, raw_text="\n".join(["Experience", *BULLETS, "Projects", PROJECT_LINE]))
        db.add(resume)
        await db.flush()
        experience = Experience(user_id=user.id, resume_id=resume.id, role="Intern", company="Northwind",
                                stack=["python"], bullets=BULLETS)
        project = Project(user_id=user.id, resume_id=resume.id, name="Ledger", stack=["go"],
                          description=f"- {PROJECT_LINE}\n")
        db.add_all([experience, project])
        await db.flush()
        db.add(ProjectClaimAuditReview(user_id=user.id, project_id=project.id, report_json={
            "narrative": {"risk_level": "high", "headline": "Claims Kafka"}, "facts": {}}))
        await db.commit()
        user.resume_id = resume.id
        user.weak = f"exp_{experience.id}_1"
        user.passive = f"proj_{project.id}_0"
    run(seed)
    return user


def rewrites(*pairs):
    return {"rewrites": [{"bullet_id": i, "rewrite": text, "rationale": "clearer"} for i, text in pairs]}


def review(client, user):
    response = client.post("/resume/review", headers=auth(user.id))
    assert response.status_code == 200, response.text[:400]
    return response.json()


def saved(user, table):
    async def go(db):
        return list((await db.scalars(select(table).where(table.user_id == user.id))).all())
    return run(go)


def test_the_review_lists_every_bullet_with_its_issues(client, owner, model):
    model.will(NARRATIVE, rewrites((owner.weak, "Owned the deployment pipeline of the whole team")))

    report = review(client, owner)

    by_text = {b["original"]: [i["type"] for i in b["issues"]] for b in report["bullet_reviews"]}
    assert by_text == {
        BULLETS[0]: [],
        BULLETS[1]: ["missing_metric", "weak_verb"],
        PROJECT_LINE: ["missing_metric", "passive_voice"],
    }
    assert report["stats"] == {"total_bullets": 3, "flagged_bullets": 2, "missing_metric_count": 2,
                               "weak_verb_count": 1, "passive_voice_count": 1}
    assert report["summary"] == "A short summary."
    assert report["top_priority_fixes"] == ["Add numbers.", "Claims Kafka (project claim audit)"]
    assert report["analysis_degraded"] is False
    assert len(saved(owner, ResumeReview)) == 1


def test_without_a_model_the_review_still_reports_the_issues(client, owner, model):
    model.will({"wrong": 1}, {"wrong": 1}, {"wrong": 1}, {"wrong": 1})

    report = review(client, owner)

    assert report["analysis_degraded"] is True
    assert report["stats"]["flagged_bullets"] == 2
    assert not any(b["rewrite"] for b in report["bullet_reviews"])
    assert report["summary"].startswith("2 of 3 bullets were flagged")


# --- one score ---------------------------------------------------------------

def analyses(user) -> int:
    return len(saved(user, ResumeAnalysis))


def test_the_review_has_no_score_of_its_own(client, owner, model):
    model.will(NARRATIVE, rewrites())
    assert "overall_score" not in review(client, owner)
    shown = client.get("/resume/workspace", headers=auth(owner.id)).json()
    assert "overall_score" not in shown["latest_review"]
    assert shown["latest_analysis"]["overall_score"] > 0  # the one score


def test_a_review_runs_the_analysis_it_is_built_on_if_there_is_none(client, owner, model):
    assert analyses(owner) == 0
    model.will(NARRATIVE, rewrites())
    report = review(client, owner)
    [analysis] = saved(owner, ResumeAnalysis)
    assert report["ats_flags"] == analysis.analysis_json["warnings"] != []


def test_a_review_uses_the_analysis_there_is(client, owner, model):
    stored = {"overall_score": 41, "warnings": [{"type": "t", "severity": "low", "detail": "From before."}]}

    async def go(db):
        db.add(ResumeAnalysis(user_id=owner.id, resume_id=owner.resume_id, analysis_json=stored))
        await db.commit()
    run(go)
    model.will(NARRATIVE, rewrites())

    assert review(client, owner)["ats_flags"] == stored["warnings"]
    assert analyses(owner) == 1


def test_an_older_resumes_analysis_is_not_used(client, owner, model):
    async def go(db):
        older = Resume(user_id=owner.id, raw_text="old", created_at=datetime(2020, 1, 1, tzinfo=timezone.utc))
        db.add(older)
        await db.flush()
        db.add(ResumeAnalysis(user_id=owner.id, resume_id=older.id,
                              analysis_json={"overall_score": 1, "warnings": []}))
        await db.commit()
    run(go)
    model.will(NARRATIVE, rewrites())

    assert review(client, owner)["ats_flags"] != []
    assert analyses(owner) == 2


def test_reviewing_without_a_resume_says_so(client, seeded, model):
    async def go(db):
        user = User(name="No", email=f"{uuid.uuid4().hex}@example.test", auth_provider="local",
                    target_roles=[], target_companies=[])
        db.add(user)
        await db.commit()
        return user.id
    response = client.post("/resume/review", headers=auth(run(go)))
    assert response.status_code == 400 and "resume" in response.json()["detail"].lower()
    assert model.requests == []


# --- the analysis: rules only ------------------------------------------------

def analyze(client, user):
    return client.start("POST", "/resume/analyze", headers=auth(user.id))


def test_the_analysis_answers_at_once_without_a_model(client, owner, model):
    response = analyze(client, owner)

    assert response.status_code == 200, response.text[:300]
    assert response.json()["overall_score"] > 0 and "role_fit" not in response.json()
    assert response.json()["modules"]["content"]["total_bullets"] == 3
    assert model.requests == [] and analyses(owner) == 1


def test_the_same_resume_always_scores_the_same(client, owner, model):
    first, second = analyze(client, owner).json(), analyze(client, owner).json()
    assert {**first, "created_at": None} == {**second, "created_at": None}


def test_the_analysis_is_not_ai_work(client, owner, model, monkeypatch):
    monkeypatch.setattr(settings, "require_confirmed_email", True)
    monkeypatch.setattr(rate_limit.ai_work, "limit", 1)
    rate_limit.ai_work.clear()
    assert [analyze(client, owner).status_code for _ in range(3)] == [200] * 3
    assert model.requests == []
    rate_limit.ai_work.clear()


def test_the_resume_page_asks_the_model_nothing_about_role_fit(client, owner, model):
    page = client.get("/resume/workspace", headers=auth(owner.id))
    assert page.status_code == 200 and "role_fit" not in page.json()
    assert model.requests == []


# --- rewrites are checked against their bullet -------------------------------

def rewritten(client, user, model, text, bullet=None):
    model.will(NARRATIVE, rewrites((bullet or user.weak, text)))
    report = review(client, user)
    return next(b for b in report["bullet_reviews"] if b["bullet_id"] == (bullet or user.weak))


def test_a_rewrite_with_a_figure_the_bullet_does_not_state_is_removed(client, owner, model):
    found = rewritten(client, owner, model, "Ran the deployment pipeline for a team of 12")
    assert (found["rewrite"], found["flags"]) == (None, [])
    assert found["original"] == BULLETS[1]


def test_new_wording_is_shown_with_what_to_check(client, owner, model):
    found = rewritten(client, owner, model, "Led the deployment pipeline of the whole team using Kubernetes")
    assert found["rewrite"].startswith("Led")
    assert any("Kubernetes" in flag for flag in found["flags"])


def test_a_made_up_bullet_id_changes_nothing(client, owner, model):
    model.will(NARRATIVE, rewrites(("exp_made_up_0", "Invented")))
    assert not any(b["rewrite"] for b in review(client, owner)["bullet_reviews"])


def test_a_review_saved_before_the_check_is_checked_when_shown(client, owner, model):
    old = {"overall_score": 77.0, "summary": "s", "stats": {}, "bullet_reviews": [
        {"bullet_id": "a", "original": "Fixed the build", "rewrite": "Cut build time by 90%"},
        {"bullet_id": "b", "original": "Fixed the build", "rewrite": "Rescued the build"},
        {"bullet_id": "c", "original": "Fixed the build"},
    ]}

    async def go(db):
        db.add(ResumeReview(user_id=owner.id, resume_id=owner.resume_id, review_json=old,
                            created_at=datetime.now(timezone.utc)))
        await db.commit()
    run(go)

    page = client.get("/resume/workspace", headers=auth(owner.id)).json()

    shown = {b["bullet_id"]: b for b in page["latest_review"]["bullet_reviews"]}
    assert shown["a"]["rewrite"] is None
    assert shown["b"]["rewrite"] == "Rescued the build" and shown["b"]["flags"]
    assert shown["c"]["flags"] == []
