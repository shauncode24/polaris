import pytest
from pydantic import ValidationError

from app.schemas.shared.sync import GithubSyncRequest


@pytest.mark.parametrize("typed", [
    "octocat",
    " @octocat ",
    "https://github.com/octocat",
    "github.com/octocat/",
    "https://www.GitHub.com/octocat/hello-world",
])
def test_a_pasted_address_becomes_the_username(typed):
    assert GithubSyncRequest(username=typed).username == "octocat"


@pytest.mark.parametrize("typed", ["@", "https://github.com/"])
def test_an_address_without_a_username_is_refused(typed):
    with pytest.raises(ValidationError):
        GithubSyncRequest(username=typed)
