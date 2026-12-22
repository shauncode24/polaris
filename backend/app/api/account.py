"""The user's own account: a copy of everything held about them, and deleting it."""
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.api.resume import _content_disposition
from app.core import llm_budget, rate_limit
from app.core.database import get_db
from app.core.security import verify_password
from app.models.facts import User
from app.services.account.data import delete_account, export_account
from app.services.background import jobs

router = APIRouter(prefix="/account", tags=["account"])
logger = logging.getLogger(__name__)

WRONG_PASSWORD = "That password isn't right."
WRONG_EMAIL = "Type your account's email address exactly to confirm."


class DeleteAccountRequest(BaseModel):
    """Proof that this is meant: the password, or, for an account without one,
    its email address.
    """
    password: str | None = None
    email: str | None = None


async def _confirm(user: User, payload: DeleteAccountRequest) -> None:
    # 403, not 401: the sign-in is fine, and the app mustn't try to renew it.
    if user.password_hash:
        if not payload.password or not await verify_password(payload.password, user.password_hash):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=WRONG_PASSWORD)
    elif (payload.email or "").strip().lower() != (user.email or "").lower():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=WRONG_EMAIL)


class AiUsage(BaseModel):
    used: int
    limit: int | None  # None: no limit


@router.get("/ai-usage", response_model=AiUsage)
async def get_ai_usage(current_user: User = Depends(get_current_user)):
    """The user's AI requests today, by the UTC day."""
    limit = llm_budget.DAILY_CALLS
    return AiUsage(used=await llm_budget.calls_today(current_user.id), limit=limit if limit > 0 else None)


@router.get("/export")
async def export_my_data(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    content = await export_account(db, current_user.id)
    name = f"polaris-data-{datetime.now(timezone.utc).date()}.zip"
    return Response(
        content=content, media_type="application/zip",
        headers={"Content-Disposition": _content_disposition(name, "attachment"), "Cache-Control": "no-store"},
    )


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def delete_my_account(
    payload: DeleteAccountRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Deletes the account and all its data. It can't be undone."""
    user_id = current_user.id
    # As strict as signing in: this too is a place to guess a password.
    wait = rate_limit.sign_ins.hit(("delete-account", user_id))
    if wait is not None:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many attempts. Try again in {wait} seconds.",
            headers={"Retry-After": str(wait)},
        )
    await _confirm(current_user, payload)
    await jobs.cancel_for(user_id)  # nothing more is done with their data
    await delete_account(db, user_id)
    logger.info("Deleted account (id=%s)", user_id)
