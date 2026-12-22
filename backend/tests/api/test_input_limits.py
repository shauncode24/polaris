"""Sign-in capitals, over-long input, and what an unexpected failure looks like."""
import uuid

import pytest

from app.main import app
from tests.api.test_password_auth import login, register

ORIGIN = "http://localhost:5173"


def auth(response) -> dict:
    return {"Authorization": f"Bearer {response.json()['access_token']}", "Origin": ORIGIN}


def test_capitals_in_an_address_do_not_matter(client, seeded):
    name = uuid.uuid4().hex
    assert register(client, f"Casey{name}@example.com").status_code == 200

    assert login(client, f"casey{name}@example.com").status_code == 200
    assert register(client, f"CASEY{name}@example.com").status_code == 400


@pytest.mark.parametrize("first_name", ["", "   ", "a" * 101])
def test_a_name_that_cannot_be_saved_is_refused(client, seeded, first_name):
    response = client.post("/auth/register", json={
        "first_name": first_name, "email": f"{uuid.uuid4().hex}@example.com", "password": "password123",
    })

    assert response.status_code == 422


@pytest.mark.parametrize("path,body,status", [
    ("/goals", {"title": ""}, 422),
    ("/goals", {"title": "a" * 501}, 422),
    ("/goals", {"title": "a\u0000b"}, 400),
    ("/sync/leetcode/manual", {"tag_counts": {"x" * 101: 1}}, 422),
    ("/sync/leetcode/manual", {"tag_counts": {"array": -1}}, 422),
], ids=["blank title", "long title", "null byte", "long tag", "negative count"])
def test_bad_input_gets_a_readable_refusal(client, seeded, path, body, status):
    headers = auth(register(client, f"{uuid.uuid4().hex}@example.com"))

    response = client.post(path, json=body, headers=headers)

    assert response.status_code == status, response.text[:300]
    assert response.headers["access-control-allow-origin"] == ORIGIN


def test_an_unexpected_error_can_be_read_by_the_page(client, seeded):
    path = f"/broken-{uuid.uuid4().hex}"

    def broken():
        raise RuntimeError("boom")

    app.add_api_route(path, broken)
    try:
        response = client.get(path, headers={"Origin": ORIGIN})
    finally:
        app.router.routes.pop()

    assert response.status_code == 500
    assert response.headers["access-control-allow-origin"] == ORIGIN
    assert response.json()["request_id"] == response.headers["x-request-id"]
    assert "boom" not in response.text
