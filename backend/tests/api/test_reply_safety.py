"""What a model reply cannot do, however its input steered it: break a save, or
change what other users' data is read as. Real database; the model is stubbed.
"""
import uuid

import pytest
from sqlalchemy import select

from app.models.facts import Education, Experience, Project
from app.models.linkedin import LinkedInProfile
from app.models.structure import Skill, SkillAlias
from app.services.resume.skill_classifier import resolve_skills
from tests.api.test_evidence import auth, run
from tests.api.test_job_library import new_user
from tests.llm_stub import model  # noqa: F401 (a fixture)

LONG = "x" * 5000
# Characters a database refuses: a null byte, and half of a surrogate pair.
UNSTORABLE = "Bad\u0000 and \ud800 text"


@pytest.fixture(autouse=True)
def quiet(monkeypatch):
    async def nothing(*args, **kwargs):
        return None
    for module in ("linkedin", "resume"):
        monkeypatch.setattr(f"app.api.{module}.trigger_identity_refresh", nothing)


def classified(*entries):
    return {"results": [{"raw": raw, "canonical": canonical, "is_valid_skill": True}
                        for raw, canonical in entries]}


def resolve(*raw):
    async def go(db):
        found = await resolve_skills(set(raw), db)
        await db.commit()
        return found
    return run(go)


def alias(raw):
    return run(lambda db: db.scalar(select(SkillAlias).where(SkillAlias.raw_string == raw.lower())))


def rows(user, table):
    async def go(db):
        return list((await db.scalars(select(table).where(table.user_id == user.id))).all())
    return run(go)


def unique(name):
    return f"{name} {uuid.uuid4().hex[:8]}"


# --- the skill cache every user reads ----------------------------------------

def test_a_reply_cannot_classify_a_skill_nobody_asked_about(seeded, model):
    asked, planted = unique("Asked"), unique("Planted")
    model.will(classified((asked, "asked_tool"), (planted, "python")))

    assert resolve(asked) == {asked: "asked_tool"}

    assert alias(asked).canonical_name == "asked_tool"
    assert alias(planted) is None


@pytest.mark.parametrize("canonical", [LONG, "Not A Name!", "drop table skills;", ""])
def test_a_name_that_is_not_a_skill_name_is_not_kept(seeded, model, canonical):
    asked = unique("Odd")
    model.will(classified((asked, canonical)))

    assert resolve(asked) == {asked: None}
    assert alias(asked) is None


@pytest.mark.parametrize("canonical", ["kubernetes", "c++", "c#", "node.js", "scikit_learn", "ci/cd"])
def test_ordinary_skill_names_are_kept(seeded, model, canonical):
    asked = unique("Fine")
    model.will(classified((asked, canonical)))
    assert resolve(asked) == {asked: canonical}


def test_a_text_too_long_to_be_a_skill_is_never_sent_or_stored(seeded, model):
    assert resolve(LONG) == {LONG: None}
    assert model.requests == [] and alias(LONG[:255]) is None


# --- values a save would refuse ----------------------------------------------

def resume_reply(text):
    return {
        "experiences": [{"role": text, "company": text, "start_date": text, "bullets": [text]}],
        "projects": [{"name": text, "description": text, "stack": [text]}],
        "education": [{"institution": text, "degree": text, "field_of_study": text, "details": [text]}],
        "skills": [text],
    }


def linkedin_reply(text):
    return {
        "headline": text, "about": text,
        "experience": [{"role": text, "company": text, "date_range": text, "bullets": [text]}],
        "education": [{"institution": text, "degree": text, "field_of_study": text, "date_range": text}],
        "skills": [text], "achievements": [text],
    }


@pytest.mark.parametrize("text", [LONG, UNSTORABLE], ids=["too long", "unstorable characters"])
def test_a_resume_reply_with_such_values_is_still_saved(client, seeded, model, monkeypatch, text):
    async def read(raw_bytes):
        return "A resume"
    monkeypatch.setattr("app.api.resume.extract_text_from_pdf_bytes", read)
    model.will(resume_reply(text), classified(), classified())
    user = new_user()

    response = client.post("/resume/upload", headers=auth(user.id),
                           files={"file": ("cv.pdf", b"%PDF-1.4 stub", "application/pdf")})

    assert response.status_code == 200, response.text[:400]
    [experience] = [e for e in rows(user, Experience) if e.company != "Acme"]
    assert 0 < len(experience.role) <= 255 and "\u0000" not in experience.role
    assert len([p for p in rows(user, Project) if p.name != "Ledger"]) == 1
    assert len(rows(user, Education)) == 1


@pytest.mark.parametrize("text", [LONG, UNSTORABLE], ids=["too long", "unstorable characters"])
def test_a_linkedin_reply_with_such_values_is_still_saved(client, seeded, model, text):
    model.will(linkedin_reply(text), classified())
    user = new_user()

    response = client.post("/linkedin/ingest", headers=auth(user.id), json={"raw_text": "A profile"})

    assert response.status_code == 200, response.text[:400]
    assert len(rows(user, LinkedInProfile)) == 1
    [experience] = [e for e in rows(user, Experience) if e.source == "linkedin"]
    assert len(experience.role) <= 255 and len(experience.company) <= 255


def test_a_job_reply_with_such_values_is_still_saved(client, seeded, model):
    skill = {"skill": LONG, "proficiency_signal": "not_specified"}
    model.will({
        "job": {"required_skills": [skill, {"skill": UNSTORABLE}], "implicit_skills": [], "nice_to_have": [],
                "qualification_requirements": {}, "company": UNSTORABLE, "role": LONG},
        "company": {},
    }, classified(), {"level": "mid"})
    user = new_user()

    response = client.post("/job-intelligence/analyze", headers=auth(user.id),
                           json={"raw_text": "Engineer wanted"})

    assert response.status_code == 200, response.text[:400]
    assert run(lambda db: db.scalar(select(Skill.id).where(Skill.canonical_name == LONG[:255]))) is None
