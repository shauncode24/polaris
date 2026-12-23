import re

from pydantic import BaseModel, field_validator

MAX_USERNAME_LEN = 100
MAX_TOKEN_LEN = 255


def _validate_username(v: str | None, field_name: str) -> str | None:
    if v is None:
        return v
    stripped = v.strip()
    if not stripped:
        raise ValueError(f"{field_name} must not be blank if provided.")
    if len(stripped) > MAX_USERNAME_LEN:
        raise ValueError(f"{field_name} must be {MAX_USERNAME_LEN} characters or fewer.")
    return stripped


# People paste their profile's address or "@name" where the username goes.
_GITHUB_ADDRESS = re.compile(r"^(?:https?://)?(?:www\.)?github\.com/", re.IGNORECASE)


def _github_username(v: str | None) -> str | None:
    if v is None:
        return v
    name = _GITHUB_ADDRESS.sub("", v.strip()).removeprefix("@")
    return _validate_username(name.split("/")[0], "username")


class GithubSyncRequest(BaseModel):
    username: str | None = None
    token: str | None = None

    # Bounded, since these go to the GitHub API client.
    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str | None) -> str | None:
        return _github_username(v)

    @field_validator("token")
    @classmethod
    def validate_token(cls, v: str | None) -> str | None:
        if v is None:
            return v
        stripped = v.strip()
        if not stripped:
            raise ValueError("token must not be blank if provided.")
        if len(stripped) > MAX_TOKEN_LEN:
            raise ValueError(f"token must be {MAX_TOKEN_LEN} characters or fewer.")
        return stripped


class LeetcodeSyncRequest(BaseModel):
    username: str | None = None

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str | None) -> str | None:
        return _validate_username(v, "username")