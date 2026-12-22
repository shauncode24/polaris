"""Settings that the server must refuse to start with."""
import pytest

from app.core.settings import ConfigurationError, Settings


@pytest.mark.parametrize("secret", ["", "short", "change-me-to-a-long-random-string"])
def test_a_weak_jwt_secret_is_refused(monkeypatch, secret):
    monkeypatch.setenv("JWT_SECRET", secret)
    with pytest.raises(ConfigurationError):
        Settings()


def test_a_long_jwt_secret_is_accepted(monkeypatch):
    monkeypatch.setenv("JWT_SECRET", "k" * 32)
    assert Settings().jwt_secret == "k" * 32
