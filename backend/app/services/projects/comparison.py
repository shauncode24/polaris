"""Goal-aware project ranking: the whole portfolio scored against the target role
(the skills the latest comparison found evidence for) when there is one.
Deterministic; the prose explanation comes from the Project Intelligence agent.
"""
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.evidence.matching import known_canonicals
from app.services.job_intelligence.gap_results import get_latest_gap_result
from app.schemas.projects.project_intelligence import GoalAwareRanking, PortfolioComparisonResponse
from app.schemas.projects.projects import ComparisonMetric, ProjectComparison
from app.services.projects.overview import build_projects_overview
from app.services.projects.scoring import AI_SKILLS, BACKEND_SKILLS
from app.services.resume.claim_risk import apply_claim_risk_penalty

BASE_WEIGHT = 1.0
JD_MATCH_WEIGHT = 2.0
UNDERSOLD_BONUS = 0.5
COLLABORATION_BONUS = 0.5
# Maintenance advice from overview.py: a "resume_it" project (stale but good) is
# worth raising before it's forgotten; a "retire_it" one (stale and weak) should
# not lead.
ABANDONMENT_RESUME_IT_BONUS = 0.5
ABANDONMENT_RETIRE_IT_PENALTY = 0.5

# Claim-risk severity used both for the ranking penalty above and for the
# reconciled pairwise "Lower claim-audit risk" metric below, so the two
# views of the same portfolio agree with each other instead of the
# pairwise card computing risk from a totally separate calculation.
_CLAIM_RISK_SEVERITY = {"high": 2, "medium": 1, "undersold": -1, None: 0}


async def _skills_shown_for_job(db: AsyncSession, user_id, job_intelligence_id=None) -> set[str]:
    """What the latest compared job asks for that the user has evidence of."""
    gap_row = await get_latest_gap_result(db, user_id, job_intelligence_id)
    if gap_row is None:
        return set()
    report = gap_row.report_json or {}
    return {item["skill"] for item in report.get("have", []) + report.get("partial", []) if item.get("skill")}


def _winner(a_name: str, b_name: str, a_value: float, b_value: float) -> str:
    if a_value == b_value:
        return "Tie"
    return a_name if a_value > b_value else b_name


async def build_goal_aware_ranking(db: AsyncSession, user_id, job_intelligence_id=None, overview=None) -> PortfolioComparisonResponse:
    overview = overview or await build_projects_overview(db, user_id)
    if not overview.projects:
        return PortfolioComparisonResponse(ranked=[], lead_project=None, recommendation="")

    wanted = await _skills_shown_for_job(db, user_id, job_intelligence_id)
    canonicals = await known_canonicals(db, {s for p in overview.projects for s in p.stack}) if wanted else {}

    ranked_items: list[GoalAwareRanking] = []
    for p in overview.projects:
        reasons: list[str] = []
        score = BASE_WEIGHT * p.rating

        # In proportion to how much of what the job asks for this project shows.
        relevant = [s for s in p.stack if canonicals.get(s) in wanted]
        if relevant:
            score += JD_MATCH_WEIGHT * len({canonicals[s] for s in relevant}) / len(wanted)
            reasons.append(f"Shows {', '.join(relevant)}, which your latest compared job asks for")

        if p.claim_risk in ("high", "medium"):
            score = apply_claim_risk_penalty(score, p.claim_risk)
            reasons.append("Your resume claims something its code doesn't show")
        elif p.claim_risk == "undersold":
            score += UNDERSOLD_BONUS
            reasons.append("Its code shows more than your resume says")

        if p.collaboration_mode in ("collaborative", "mixed"):
            score += COLLABORATION_BONUS
            reasons.append("Shows work with other people, through pull requests and reviews")

        if p.abandonment_status == "resume_it":
            score += ABANDONMENT_RESUME_IT_BONUS
            reasons.append("Good work that hasn't been touched for a while")
        elif p.abandonment_status == "retire_it":
            score -= ABANDONMENT_RETIRE_IT_PENALTY
            reasons.append("Not touched for a while, and less complete than the others")

        ranked_items.append(GoalAwareRanking(
            project_id=p.id, project_name=p.name, score=round(score, 2), reasons=reasons,
        ))

    ranked_items.sort(key=lambda r: r.score, reverse=True)
    lead = ranked_items[0].project_name if ranked_items else None
    for item in ranked_items:
        item.reasons = item.reasons or ["Placed by its overall rating"]
    recommendation = (
        f"Lead with {lead}. {ranked_items[0].reasons[0]}."
        if ranked_items else ""
    )

    return PortfolioComparisonResponse(ranked=ranked_items, lead_project=lead, recommendation=recommendation)


async def build_projects_comparison(db: AsyncSession, user_id, overview=None) -> ProjectComparison | None:
    """The pairwise comparison card: the top two of the goal-aware ranking, so the
    winner reflects relevance to the target job when there is one. One axis
    (claim-audit risk) is a real ranking input, so the card helps explain the
    winner.
    """
    overview = overview or await build_projects_overview(db, user_id)
    ranking = await build_goal_aware_ranking(db, user_id, overview=overview)
    if len(ranking.ranked) < 2:
        return None
    by_id = {p.id: p for p in overview.projects}
    a = by_id[ranking.ranked[0].project_id]
    b = by_id[ranking.ranked[1].project_id]

    a_stack = {s.lower() for s in a.stack}
    b_stack = {s.lower() for s in b.stack}

    complexity_winner = _winner(a.name, b.name, len(a.stack) + len(a.capabilities), len(b.stack) + len(b.capabilities))
    ai_winner = _winner(a.name, b.name, len(a_stack & AI_SKILLS), len(b_stack & AI_SKILLS))
    backend_winner = _winner(a.name, b.name, len(a_stack & BACKEND_SKILLS), len(b_stack & BACKEND_SKILLS))
    goal_winner = _winner(a.name, b.name, ranking.ranked[0].score, ranking.ranked[1].score)

    a_risk = _CLAIM_RISK_SEVERITY.get(a.claim_risk, 0)
    b_risk = _CLAIM_RISK_SEVERITY.get(b.claim_risk, 0)
    claim_risk_winner = _winner(a.name, b.name, -a_risk, -b_risk)  # lower severity wins

    metrics = [
        ComparisonMetric(label="More complex", winner=complexity_winner),
        ComparisonMetric(label="Deeper AI", winner=ai_winner),
        ComparisonMetric(label="Stronger backend", winner=backend_winner),
        ComparisonMetric(label="Lower claim-audit risk", winner=claim_risk_winner),
        ComparisonMetric(label="Best fit for your target role", winner=goal_winner),
    ]

    return ProjectComparison(
        project_a=a.name, project_b=b.name, metrics=metrics, recommendation=ranking.recommendation,
    )
