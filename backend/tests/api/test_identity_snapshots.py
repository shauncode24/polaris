"""A saved identity: what it says when the model fails, and flagging one as wrong."""
import pytest

from app.schemas.identity.engineering_identity import IdentityFacts, TopSkillEntry
from app.schemas.identity.role_fit import RoleFitResult
from app.services.identity import identity_synthesizer
from app.services.identity.identity_builder import _get_cached_role_fit
from app.services.identity.identity_synthesizer import _fallback_narrative
from app.services.identity.weekly_brief import _get_latest_two_identities
from tests.api.test_evidence import auth, run
from tests.api.test_job_library import new_user


@pytest.fixture
def user(client, seeded):
    return new_user()


def make(user, monkeypatch, **facts):
    async def ready(db, user_id):
        return IdentityFacts(**facts)
    monkeypatch.setattr(identity_synthesizer, "build_identity_facts", ready)
    return run(lambda db: identity_synthesizer.generate_engineering_identity(db, user.id))


def test_a_flagged_identity_is_no_longer_the_current_one(client, user, monkeypatch):
    first = make(user, monkeypatch)
    second = make(user, monkeypatch)
    current = client.get("/identity", headers=auth(user.id)).json()
    assert current["id"] == str(second.id) != str(first.id)

    flagged = client.post(f"/identity/{second.id}/invalidate", headers=auth(user.id), json={"reason": "Old sync"})

    assert flagged.json()["invalidated_reason"] == "Old sync"
    assert client.get("/identity", headers=auth(user.id)).json()["id"] == str(first.id)
    history = client.get("/identity/history", headers=auth(user.id)).json()
    assert [entry["is_invalidated"] for entry in history] == [True, False]


@pytest.mark.parametrize("rationale, reused", [("Python at work", True), ("Role-fit narrative is temporarily unavailable.", False)])
def test_a_failed_rating_is_not_reused(user, monkeypatch, rationale, reused):
    make(user, monkeypatch, role_fit_evidence_hash="same",
         role_fit=[RoleFitResult(role="Backend Engineer", rating=1, rationale=rationale)])
    assert bool(run(lambda db: _get_cached_role_fit(db, user.id, "same"))) is reused


def test_the_simple_summary_names_the_best_role_and_no_internal_fields():
    narrative = _fallback_narrative(IdentityFacts(
        role_fit=[RoleFitResult(role="Backend Engineer", rating=2), RoleFitResult(role="AI/ML Engineer", rating=4)],
        top_skills=[TopSkillEntry(skill="data_structures", confidence=0.75, corroboration_count=1)],
        source_freshness={"github": {"connected": False}}, evidence_coverage={"missing_sources": 1},
    ))
    assert narrative.headline == "AI/ML Engineer"
    said = [claim for entry in (*narrative.strongest_signals, *narrative.biggest_gaps)
            for claim in (entry.statement, entry.grounded_in)]
    assert said == ["Data Structures is one of your best-evidenced skills.", "75% confidence, from 1 kind of evidence",
                    "1 source of evidence not added yet.", "GitHub"]


def test_without_a_role_that_fits_no_role_is_named():
    weak = [RoleFitResult(role="Backend Engineer", rating=1)]
    assert _fallback_narrative(IdentityFacts(role_fit=weak)).headline == "Engineering profile"


def test_the_weekly_brief_skips_a_flagged_identity(client, user, monkeypatch):
    kept, wrong = make(user, monkeypatch), make(user, monkeypatch)
    client.post(f"/identity/{wrong.id}/invalidate", headers=auth(user.id), json={"reason": "Old sync"})

    current, _ = run(lambda db: _get_latest_two_identities(db, user.id))

    assert current.id == kept.id
