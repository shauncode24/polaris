"""The readiness check and the request size limit."""
import pytest

from app.core.settings import settings


def test_ready_when_the_database_answers(client, seeded):
    assert client.get("/ready").json() == {"status": "ready"}


@pytest.mark.parametrize("chunked", [False, True])
def test_a_body_over_the_limit_is_refused(client, seeded, monkeypatch, chunked):
    monkeypatch.setattr(settings, "max_request_body_bytes", 100)
    body = b'{"email": "a@example.com", "password": "' + b"x" * 200 + b'"}'

    response = client.post(
        "/auth/login", content=iter([body]) if chunked else body,
        headers={"Content-Type": "application/json"},
    )

    assert response.status_code == 413, response.text[:300]
