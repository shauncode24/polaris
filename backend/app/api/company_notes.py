from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.facts import CompanyNote, User
from app.schemas.shared.company_notes import CompanyNoteCreateRequest, CompanyNoteResponse, CompanyNoteText

router = APIRouter(prefix="/company-notes", tags=["company-notes"])


def _view(note: CompanyNote) -> CompanyNoteResponse:
    return CompanyNoteResponse(
        id=str(note.id), company=note.company, pasted_content=note.pasted_content, created_at=note.created_at,
    )


async def _owned_note(note_id: UUID, current_user: User = Depends(get_current_user), db=Depends(get_db)) -> CompanyNote:
    note = await db.scalar(
        select(CompanyNote).where(CompanyNote.id == note_id, CompanyNote.user_id == current_user.id)
    )
    if note is None:
        raise HTTPException(status_code=404, detail="Note not found.")
    return note


@router.post("", response_model=CompanyNoteResponse)
async def create_company_note(
    payload: CompanyNoteCreateRequest,
    current_user: User = Depends(get_current_user),
    db=Depends(get_db),
):
    note = CompanyNote(
        user_id=current_user.id,
        company=payload.company.strip(),
        pasted_content=payload.pasted_content,
        created_at=datetime.now(timezone.utc),
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)
    return _view(note)


@router.get("", response_model=list[CompanyNoteResponse])
async def list_company_notes(
    company: str | None = None,
    current_user: User = Depends(get_current_user),
    db=Depends(get_db),
):
    stmt = select(CompanyNote).where(CompanyNote.user_id == current_user.id)
    if company:
        stmt = stmt.where(func.lower(CompanyNote.company) == company.strip().lower())
    result = await db.execute(stmt.order_by(CompanyNote.created_at.desc()))
    return [_view(note) for note in result.scalars().all()]


@router.patch("/{note_id}", response_model=CompanyNoteResponse)
async def edit_company_note(payload: CompanyNoteText, note: CompanyNote = Depends(_owned_note), db=Depends(get_db)):
    note.pasted_content = payload.pasted_content
    await db.commit()
    return _view(note)


@router.delete("/{note_id}", status_code=204)
async def delete_company_note(note: CompanyNote = Depends(_owned_note), db=Depends(get_db)):
    await db.delete(note)
    await db.commit()
