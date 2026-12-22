"""Each project's own timeline, read from consecutive PortfolioAnalysis rows
(written by github_sync.py): their dated observations about projects, not
account events.
"""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.github_analysis import PortfolioAnalysis
from app.models.inference import ProjectClaimAuditReview
from app.models.facts import Project
from app.schemas.projects.projects import MilestoneItem

MAX_SNAPSHOTS = 6


async def build_recent_milestones(db: AsyncSession, user_id, limit: int = 5) -> list[MilestoneItem]:
    result = await db.execute(
        select(PortfolioAnalysis)
        .where(PortfolioAnalysis.user_id == user_id)
        .order_by(PortfolioAnalysis.computed_at.desc())
        .limit(MAX_SNAPSHOTS)
    )
    snapshots = list(result.scalars().all())

    milestones: list[MilestoneItem] = []
    seen: set[str] = set()  # each sync repeats what is still true: only the newest is kept
    for snapshot in snapshots:
        for obs in (snapshot.observations or [])[:3]:
            if obs in seen:
                continue
            seen.add(obs)
            milestones.append(MilestoneItem(label=obs, occurred_at=snapshot.computed_at))

    # Real project-scoped events (claim-audit risk findings) — not just
    # account-wide GitHub-sync observations.
    proj_result = await db.execute(select(Project.id, Project.name).where(Project.user_id == user_id))
    projects_by_id = {pid: name for pid, name in proj_result.all()}
    if projects_by_id:
        audit_result = await db.execute(
            select(ProjectClaimAuditReview)
            .where(ProjectClaimAuditReview.project_id.in_(projects_by_id.keys()))
            .order_by(ProjectClaimAuditReview.created_at.desc())
            .limit(limit)
        )
        for row in audit_result.scalars().all():
            narrative = (row.report_json or {}).get("narrative", {})
            risk = narrative.get("risk_level")
            if risk in ("high", "medium"):
                project_name = projects_by_id.get(row.project_id, "a project")
                milestones.append(MilestoneItem(
                    label=f"Claims check on {project_name}: {narrative.get('headline', '')}",
                    occurred_at=row.created_at,
                ))

    milestones.sort(key=lambda m: m.occurred_at, reverse=True)
    return milestones[:limit]
