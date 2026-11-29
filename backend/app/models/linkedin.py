import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base_types import uuid_pk


class LinkedInProfile(Base):
    """Raw and parsed LinkedIn profile data, append-only like Resume: every paste
    adds a row.

    LinkedIn is read only from text the user pastes (headline, about, experience,
    education, skills, achievements), never scraped. `raw_text` is the pasted
    text; `parsed_json` is the structure the model read from it (see
    schemas/linkedin/linkedin.py), kept for provenance and debugging. The facts
    that feed the evidence record are written into Experience, Education and
    SkillEvidence by services/linkedin/linkedin_ingestion.py.
    """
    __tablename__ = "linkedin_profiles"

    id: Mapped[uuid.UUID] = uuid_pk()
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), index=True)
    raw_text: Mapped[str] = mapped_column(Text)
    parsed_json: Mapped[dict] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))