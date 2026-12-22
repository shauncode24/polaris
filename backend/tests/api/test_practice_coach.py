"""The practice coach's saved sessions and company notes."""
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select

from app.models.inference import InterviewResponse
from app.services.interview.context_builder import _get_company_notes
from tests.api.test_evidence import auth, run
from tests.api.test_job_library import new_user


@pytest.fixture
def user(client, seeded):
    return new_user()


def answer(user, session_id, parent=None):
    async def save(db):
        row = InterviewResponse(
            user_id=user.id, question="Why us?", question_type="behavioral", session_id=session_id,
            parent_response_id=parent, response_json={"answer": "Because.", "response_id": None},
            created_at=datetime.now(timezone.utc) + timedelta(seconds=1 if parent else 0),
        )
        db.add(row)
        await db.commit()
        return row.id
    return run(save)


def test_a_reopened_session_says_which_answer_is_which(client, user):
    session = uuid.uuid4()
    first = answer(user, session)
    second = answer(user, session, first)

    thread = client.get(f"/interview/sessions/{session}", headers=auth(user.id)).json()

    assert [item["response_id"] for item in thread] == [str(first), str(second)]


def test_deleting_a_session_keeps_the_others(client, user):
    gone, kept = uuid.uuid4(), uuid.uuid4()
    first = answer(user, gone)
    answer(user, gone, first)
    follow_up = answer(user, kept, first)

    assert client.delete(f"/interview/sessions/{gone}", headers=auth(user.id)).status_code == 204

    sessions = client.get("/interview/sessions", headers=auth(user.id)).json()
    assert [item["session_id"] for item in sessions] == [str(kept)]
    row = run(lambda db: db.scalar(select(InterviewResponse).where(InterviewResponse.id == follow_up)))
    assert row.parent_response_id is None


def test_notes_are_edited_deleted_and_read_for_their_company_only(client, user):
    headers = auth(user.id)

    def add(company):
        return client.post("/company-notes", headers=headers, json={"company": company, "pasted_content": "old"}).json()
    note, other = add("Acme"), add("A_me")

    edited = client.patch(f"/company-notes/{note['id']}", headers=headers, json={"pasted_content": "new"})
    assert (edited.status_code, edited.json()["pasted_content"]) == (200, "new")
    assert client.patch(f"/company-notes/{note['id']}", headers=headers, json={"pasted_content": " "}).status_code == 422
    # "_" is not a wildcard here.
    assert run(lambda db: _get_company_notes(db, user.id, "a_me")) == [{"company": "A_me", "notes": "old"}]

    assert client.delete(f"/company-notes/{note['id']}", headers=headers).status_code == 204
    assert [n["id"] for n in client.get("/company-notes", headers=headers).json()] == [other["id"]]
