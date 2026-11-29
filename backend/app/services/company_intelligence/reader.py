from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.job_intelligence import CompanyIntelligenceProfileRow
from app.schemas.job_intelligence.company_intelligence import CompanyIntelligenceProfile


async def get_company_intelligence_by_source_hash(
    db: AsyncSession, user_id, source_text_hash: str
) -> CompanyIntelligenceProfile | None:
    """Job Intelligence and Company Intelligence rows deliberately have no foreign
    key between them, so either can change on its own. This reconnects them by
    the source text hash of the extraction call that made both.
    """
    result = await db.execute(
        select(CompanyIntelligenceProfileRow)
        .where(CompanyIntelligenceProfileRow.user_id == user_id)
        .where(CompanyIntelligenceProfileRow.source_text_hash == source_text_hash)
        .order_by(CompanyIntelligenceProfileRow.created_at.desc())
        .limit(1)
    )
    row = result.scalar_one_or_none()
    if row is None:
        return None
    profile = CompanyIntelligenceProfile.model_validate(row.profile_json)
    profile.id = str(row.id)
    return profile