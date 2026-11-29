"""Role fit: how well the user's evidence suits five kinds of engineering role.

The rating is the model's judgment, not arithmetic: no formula can weigh how deep
the evidence is or how skills combine, and none should be added. The model is
given only evidenced skills, with the confidence the rest of the app uses, and
never decides those numbers.

ROLE_ARCHETYPES also names the skill categories behind each role, which the
resume coherence report uses to match a target role. It rates nothing.
"""
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.llm import Prompt, llm_json
from app.schemas.identity.role_fit import RoleFitLLMOutput, RoleFitResult
from app.services.evidence.confidence import get_reconciled_skill_confidences
from app.services.taxonomy.skill_taxonomy import CATEGORY_MAP

ROLE_ARCHETYPES = {
    "Backend Engineer": {"Backend Development", "Database & Data"},
    "Frontend Engineer": {"Frontend Development"},
    "Full Stack Engineer": {"Backend Development", "Frontend Development"},
    "AI/ML Engineer": {"AI/ML Engineering"},
    "DevOps / Platform": {"Infrastructure & DevOps"},
}
VALID_ROLES = list(ROLE_ARCHETYPES)

# A role naming a category the skill taxonomy doesn't have would match nothing.
assert set().union(*ROLE_ARCHETYPES.values()) <= set(CATEGORY_MAP.values()), (
    "ROLE_ARCHETYPES references a category not present in skill_taxonomy.CATEGORY_MAP"
)

# The kinds of evidence that come from the user's repositories.
GITHUB_SOURCE_TYPES = {"github_repo"}


ROLE_FIT_SYSTEM_PROMPT = """You are assessing a candidate's evidenced fit for five engineering role
archetypes: "Backend Engineer", "Frontend Engineer", "Full Stack Engineer", "AI/ML Engineer",
"DevOps / Platform". You are given a JSON object of real, already-verified skill evidence — each
skill's canonical name, its decayed confidence score (0-1, already computed deterministically from
real project/experience/GitHub/LeetCode/certificate evidence — you do not decide this number), and
which real sources back it. You do not invent skills, scores, or evidence not present in the input.

For each of the five roles, decide a 1-5 rating and a short, specific, evidence-grounded rationale
citing real skill names from the input. A role with almost no relevant evidenced skills should score
low (1-2); a role with several well-evidenced, clearly relevant skills should score high (4-5). Use
your own engineering judgment about which skills actually matter for each role, how they combine, and
how much weight depth vs. breadth deserves here — do NOT apply any fixed formula or percentage-overlap
rule; this is a judgment call, not arithmetic.

The input also includes a "scope" string ("all_sources" or "github_only") — use it
only to phrase rationale honestly (e.g. "no GitHub evidence yet" vs. "no evidence anywhere"), never to
change how you weigh the roles themselves.

If the input has no skills at all, return a rating of 1 for every role with a rationale noting there's
no evidence yet for this scope.

Output ONLY valid JSON matching this schema, no prose, no markdown fences:
{"role_fit": [{"role": str, "rating": int, "rationale": str}]}

Use ONLY these five exact role name strings, one entry each: "Backend Engineer", "Frontend Engineer",
"Full Stack Engineer", "AI/ML Engineer", "DevOps / Platform"."""


async def build_scoped_skill_evidence(
    db: AsyncSession, user_id, source_types: set[str] | None = None
) -> list[dict]:
    """The user's skills as `get_role_fit` takes them, from evidence of the given
    types (all types if None). Read like every other confidence: hidden skills and
    items and replaced uploads don't count, and unsupported claims lower it.
    """
    confidences = await get_reconciled_skill_confidences(db, user_id, source_types)
    return [
        {"skill": skill, "confidence": round(entry["confidence"], 2), "sources": entry["sources"]}
        for skill, entry in sorted(confidences.items())
    ]


def fallback_role_fit(reason: str) -> list[RoleFitResult]:
    return [RoleFitResult(role=r, rating=1, rationale=reason) for r in VALID_ROLES]


async def get_role_fit(skill_evidence: list[dict], scope: str) -> list[RoleFitResult]:
    """The model's rating of each role, given `build_scoped_skill_evidence`'s
    list for the scope. Nothing is filtered or recomputed here.
    """
    if not skill_evidence:
        return fallback_role_fit(f"No verified skill evidence available yet for scope '{scope}'.")

    payload = {"scope": scope, "skills": skill_evidence}

    reply = await llm_json(
        Prompt(ROLE_FIT_SYSTEM_PROMPT, payload), RoleFitLLMOutput, lambda: None,
        label=f"role_fit:{scope}", expect=("role_fit",), temperature=0.3,
    )
    if reply.degraded:
        return fallback_role_fit("Role-fit narrative is temporarily unavailable.")
    parsed = reply.value

    # Only the five roles, once each, with a rating in range: the reply's names
    # and numbers aren't taken on trust.
    by_role = {r.role: r for r in parsed.role_fit if r.role in VALID_ROLES}
    results: list[RoleFitResult] = []
    for role in VALID_ROLES:
        if role in by_role:
            r = by_role[role]
            rating = max(1, min(5, r.rating))
            results.append(RoleFitResult(role=role, rating=rating, rationale=r.rationale))
        else:
            results.append(RoleFitResult(role=role, rating=1, rationale="Not returned by the model for this scope."))
    return results
