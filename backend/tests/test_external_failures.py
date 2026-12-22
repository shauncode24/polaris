"""What GitHub and LeetCode failures turn into."""
import asyncio

import httpx
import pytest

from app.services.github.github_client import GithubSyncError, refuse_unusable
from app.services.leetcode import leetcode_client


@pytest.mark.parametrize("status,headers", [
    (429, {}), (403, {"x-ratelimit-remaining": "0"}), (403, {"retry-after": "60"}), (502, {}),
])
def test_a_github_limit_or_failure_ends_the_sync(status, headers):
    with pytest.raises(GithubSyncError):
        asyncio.run(refuse_unusable(httpx.Response(status, headers=headers)))


@pytest.mark.parametrize("status,headers", [
    (200, {}), (404, {}), (409, {}), (403, {"x-ratelimit-remaining": "42"}),
])
def test_an_ordinary_github_answer_is_passed_on(status, headers):
    asyncio.run(refuse_unusable(httpx.Response(status, headers=headers)))


@pytest.mark.parametrize("body", ["<html>checking your browser</html>", "[]"])
def test_an_unreadable_leetcode_answer_offers_the_manual_form(monkeypatch, body):
    transport = httpx.MockTransport(lambda request: httpx.Response(200, text=body))
    real = httpx.AsyncClient
    monkeypatch.setattr(leetcode_client.httpx, "AsyncClient", lambda **options: real(transport=transport))

    with pytest.raises(leetcode_client.LeetCodeSyncError):
        asyncio.run(leetcode_client.fetch_leetcode_profile("someone"))
