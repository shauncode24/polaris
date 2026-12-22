import asyncio
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from cryptography.fernet import Fernet, InvalidToken

from app.core.settings import settings

# bcrypt uses only the first 72 bytes of a password and refuses longer input,
# so longer passwords are cut here. Stored hashes were always made this way.
_BCRYPT_MAX_BYTES = 72

# Encryption at rest for stored third-party credentials (the GitHub token).
# ENCRYPTION_KEY is required (settings.py refuses to start without it), so this
# is safe to build at import time.
_fernet = Fernet(settings.encryption_key.encode())


# How much work a hash takes: each step up doubles it.
BCRYPT_ROUNDS = 12


def _password_bytes(password: str) -> bytes:
    return password.encode()[:_BCRYPT_MAX_BYTES]


async def hash_password(password: str) -> str:
    # In a thread, as below: it takes about a quarter of a second, and every
    # other request would wait for it.
    salt = bcrypt.gensalt(BCRYPT_ROUNDS)
    return (await asyncio.to_thread(bcrypt.hashpw, _password_bytes(password), salt)).decode()


async def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return await asyncio.to_thread(bcrypt.checkpw, _password_bytes(plain_password), hashed_password.encode())
    except ValueError:  # the stored value isn't a bcrypt hash
        return False


# Marks a token as an access token; one without the mark is not accepted, so no
# other signed token can stand in for it.
_ACCESS = "access"


def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_minutes)
    payload = {"sub": user_id, "exp": expire, "use": _ACCESS}
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> str | None:
    """The user id in a valid, unexpired access token, or None."""
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except jwt.InvalidTokenError:
        return None
    return payload.get("sub") if payload.get("use") == _ACCESS else None


# --- Encryption at rest for sensitive third-party credentials ---------
# Never used for passwords (those stay one-way hashed with bcrypt
# above) — only for secrets we genuinely need to read back in plaintext
# to call an external API on the user's behalf (e.g. a GitHub PAT).

def encrypt_secret(plaintext: str | None) -> str | None:
    if not plaintext:
        return plaintext
    return _fernet.encrypt(plaintext.encode()).decode()


def decrypt_secret(ciphertext: str | None) -> str | None:
    if not ciphertext:
        return ciphertext
    try:
        return _fernet.decrypt(ciphertext.encode()).decode()
    except InvalidToken:
        # Defensive: a value written before encryption existed, or
        # corrupted/foreign data. Never raise into a request path over a
        # stored credential — treat it as absent so the caller falls
        # back to "no token on file" instead of crashing the request.
        return None