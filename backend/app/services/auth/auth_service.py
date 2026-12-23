import asyncio
import logging
from datetime import datetime, timezone

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token, hash_password, verify_password
from app.core.settings import settings
from app.models.facts import User
from app.services.auth.sessions import end_all_sessions

logger = logging.getLogger(__name__)


class AuthError(Exception):
    """Raised for any user-facing auth failure (bad credentials, duplicate
    email, invalid Google token) — callers translate this into a 400/401
    response instead of a 500, same graceful-degradation philosophy as
    LeetCodeSyncError elsewhere in this codebase.
    """


async def register_user(
    db: AsyncSession, first_name: str, last_name: str | None, email: str, password: str
) -> User:
    if await users_with_email(db, email):
        raise AuthError("An account with this email already exists.")

    user = User(
        name=f"{first_name} {last_name}".strip() if last_name else first_name,
        first_name=first_name,
        last_name=last_name,
        email=email,
        password_hash=await hash_password(password),
        auth_provider="local",
        target_roles=[],
        target_companies=[],
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def users_with_email(db: AsyncSession, email: str) -> list[User]:
    """Every account for an address, however its capitals were typed. The one
    written exactly like this comes first. (Older data can hold two accounts that
    differ only in capitals.)
    """
    result = await db.execute(
        select(User).where(func.lower(User.email) == email.lower())
        .order_by((User.email == email).desc(), User.created_at)
    )
    return list(result.scalars())


async def authenticate_user(db: AsyncSession, email: str, password: str) -> User:
    for user in await users_with_email(db, email):
        if user.password_hash and await verify_password(password, user.password_hash):
            return user
    raise AuthError("Invalid email or password.")


async def authenticate_with_google(db: AsyncSession, credential: str) -> User:
    if not settings.google_client_id:
        raise AuthError("Google sign-in is not configured on this server.")

    try:
        # Off the event loop: it may fetch Google's keys, and that blocks.
        idinfo = await asyncio.to_thread(
            id_token.verify_oauth2_token,
            credential,
            google_requests.Request(),
            settings.google_client_id,
            clock_skew_in_seconds=10,
        )
    except ValueError as e:
        logger.warning("Google credential refused: %s", e)
        raise AuthError("Google sign-in didn't work. Try again.") from e

    google_id = idinfo["sub"]
    email = idinfo.get("email")
    first_name = idinfo.get("given_name", "") or "Polaris User"
    last_name = idinfo.get("family_name")
    avatar_url = idinfo.get("picture")
    # Whether Google vouches that the address is this person's.
    proven = bool(email) and str(idinfo.get("email_verified")).lower() == "true"

    result = await db.execute(select(User).where(User.google_id == google_id))
    user = result.scalar_one_or_none()

    if user is None and email:
        if not proven:
            raise AuthError("Google hasn't verified this email address.")
        user = next(iter(await users_with_email(db, email)), None)
        if user is not None:
            # Existing local account with a matching email — link Google
            # to it rather than creating a duplicate user.
            if user.email_verified_at is None:
                # Whoever set its password never showed that the address was
                # theirs, and must not keep a way into what is now this
                # person's account.
                user.password_hash = None
                await end_all_sessions(db, user.id)
            user.google_id = google_id
            user.avatar_url = user.avatar_url or avatar_url

    if user is None:
        user = User(
            name=f"{first_name} {last_name}".strip() if last_name else first_name,
            first_name=first_name,
            last_name=last_name,
            email=email,
            google_id=google_id,
            avatar_url=avatar_url,
            auth_provider="google",
            target_roles=[],
            target_companies=[],
        )
        db.add(user)

    if proven and user.email.lower() == email.lower() and user.email_verified_at is None:
        user.email_verified_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(user)
    return user


def user_details(user: User) -> dict:
    """What the app is told about the signed-in user."""
    return {
        "id": str(user.id),
        "first_name": user.first_name or user.name,
        "last_name": user.last_name,
        "email": user.email,
        "avatar_url": user.avatar_url,
        "auth_provider": user.auth_provider,
        "has_password": bool(user.password_hash),
        "github_username": user.github_username,
        "leetcode_username": user.leetcode_username,
        "needs_email_confirmation": settings.require_confirmed_email and user.email_verified_at is None,
    }


def build_token_response(user: User) -> dict:
    return {
        "access_token": create_access_token(str(user.id)),
        "token_type": "bearer",
        "user": user_details(user),
    }
