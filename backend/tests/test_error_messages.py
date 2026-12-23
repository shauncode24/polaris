import httpx

from app.services.github.github_client import _refused


def test_githubs_reply_is_not_shown_to_the_user():
    request = httpx.Request("GET", "https://api.github.com/repos/a/b/commits")
    response = httpx.Response(404, request=request, json={"message": "Not Found"})

    message = str(_refused(response))

    assert "username" in message
    assert not any(part in message for part in ("404", "/repos", "{", "Not Found"))
