"""A stand-in model that answers every kind of request the app makes, about one
made-up person, so that each page can be seen filled without an API key.
"""
import asyncio
import json
import re

from app.prompts.career_planner.career_planner import CAREER_PLANNER_SYSTEM_PROMPT
from app.prompts.github.github_review import GITHUB_REVIEW_SYSTEM_PROMPT
from app.prompts.identity.identity_synthesis import IDENTITY_SYNTHESIS_SYSTEM_PROMPT
from app.prompts.identity.weekly_brief import WEEKLY_BRIEF_SYSTEM_PROMPT
from app.prompts.interview.interview_response import ANSWER_PLAN_SYSTEM_PROMPT, PROSE_GENERATION_SYSTEM_PROMPT
from app.prompts.job_intelligence.extraction import JOB_AND_COMPANY_EXTRACTION_SYSTEM_PROMPT
from app.prompts.leetcode.leetcode_review import LEETCODE_REVIEW_SYSTEM_PROMPT
from app.prompts.linkedin.extraction import LINKEDIN_EXTRACTION_SYSTEM_PROMPT
from app.prompts.projects.portfolio_narrative import PORTFOLIO_NARRATIVE_SYSTEM_PROMPT
from app.prompts.projects.project_claim_audit import CLAIM_AUDIT_SYSTEM_PROMPT
from app.prompts.projects.project_intelligence import PROJECT_INTELLIGENCE_SYSTEM_PROMPT
from app.prompts.projects.project_interview_questions import PROJECT_INTERVIEW_QUESTIONS_SYSTEM_PROMPT
from app.prompts.resume.bullet_rewriting import BULLET_REWRITE_SYSTEM_PROMPT
from app.prompts.resume.extraction import SYSTEM_PROMPT as RESUME_EXTRACTION_SYSTEM_PROMPT
from app.prompts.resume.resume_coherence import COHERENCE_SYSTEM_PROMPT
from app.prompts.resume.resume_review import RESUME_NARRATIVE_SYSTEM_PROMPT, RESUME_REWRITES_SYSTEM_PROMPT
from app.prompts.skill_gap.narrative import INTERPRETATION_SYSTEM_PROMPT
from app.services.identity.role_fit import ROLE_FIT_SYSTEM_PROMPT
from tests.api.journey.world import StandInModel
from tests.demo import people
from tests.llm_stub import reply, unfenced

LEDGER = "ledger-api"
PLANNER = "study-planner"


def _job(asked) -> dict:
    """The job whose company the text names."""
    text = json.dumps(asked)
    return next((job for name, job in people.JOBS.items() if name in text), people.JOBS["Northwind Labs"])


def _plan(asked: dict) -> dict:
    themes = ["Kubernetes basics", "Deploy ledger-api to a cluster", "Queues and events", "Dynamic programming"]
    return {"daily_plan": [{
        "day": day, "theme": themes[(day - 1) % len(themes)], "day_type": "build" if day % 2 == 0 else "learn",
        "tasks": ["Read one chapter and write down three questions.", "Solve a LeetCode Dynamic Programming problem."],
        "deliverable": "A short note on what changed your mind.", "estimated_time": "90 minutes",
        "rationale": "It closes the job's most serious gap first.",
    } for day in asked["assigned_days"]]}


ANSWERS = {
    RESUME_EXTRACTION_SYSTEM_PROMPT: lambda asked: people.RESUME,
    LINKEDIN_EXTRACTION_SYSTEM_PROMPT: lambda asked: people.LINKEDIN,
    JOB_AND_COMPANY_EXTRACTION_SYSTEM_PROMPT: _job,
    CAREER_PLANNER_SYSTEM_PROMPT: _plan,
    BULLET_REWRITE_SYSTEM_PROMPT: lambda asked: {"rewrite": (
        "Cut response times in the ledger API by adding database indexes and Redis caching."
        if "faster" in asked["bullet"] else re.sub(r"^Built", "Designed and built", asked["bullet"])
    )},
    GITHUB_REVIEW_SYSTEM_PROMPT: lambda asked: {
        "engineering_assessment": (
            f"{LEDGER} shows a layered Python service with tests and CI. The rest of the portfolio is lighter: "
            f"{PLANNER} has no tests, so quality is uneven between repositories."),
        "flagship_projects": [{"name": LEDGER, "reason": "Tests, CI, Docker and a clear layered structure."}],
        "skill_confidence_explanations": [{"skill": "Python", "explanation": "Used in two unrelated repositories."}],
        "engineering_habits": [
            {"observation": "Every active repository has a README.", "is_strength": True},
            {"observation": "Continuous integration runs on the main service.", "is_strength": True},
            {"observation": "Only one repository has automated tests.", "is_strength": False}],
        "recruiter_perspective": {
            "notices": ["A tested backend service", "Recent, regular commits", "Little sign of working with others"],
            "decision": "Likely to earn a first interview for a junior backend role."},
        "resume_integration_suggestions": ["Mention the CI set up for ledger-api."],
        "growth_story": "Recent work moves from scripts to a deployed service.",
        "improvement_roadmap": [f"Add automated tests to {PLANNER}.", f"Write a deployment guide for {LEDGER}."],
    },
    LEETCODE_REVIEW_SYSTEM_PROMPT: lambda asked: {
        "interview_coach": "You solve array and hashing problems reliably. Graphs and dynamic programming hold you back.",
        "learning_strategy": "Stop repeating easy array problems. Take one graph and one dynamic programming problem a day.",
        "target_focus_topics": ["Graphs", "Dynamic Programming"],
        "roadmap_actions": ["Solve five medium graph problems.", "Redo two missed problems without notes."],
    },
    PORTFOLIO_NARRATIVE_SYSTEM_PROMPT: lambda asked: {
        "narrative": "A backend-leaning portfolio with one strong service and several smaller tools.",
        "testing_pattern": "Tests in 1 of 4 projects.", "collaboration_pattern": "Mostly solo work.",
        "specialization": "Python web services", "biggest_weakness": "Little automated testing outside ledger-api.",
    },
    CLAIM_AUDIT_SYSTEM_PROMPT: lambda asked: {
        "headline": "Most of what the resume says is backed by the code.", "risk_level": "low",
        "talking_points": ["The test suite covers the posting rules."],
        "fixes": ["Point to the caching code, or drop Redis from the list."],
    },
    PROJECT_INTELLIGENCE_SYSTEM_PROMPT: lambda asked: {
        "framing": "simple", "explanation": "It records money moving between accounts and never loses a cent.",
        "strongest_technical_decision": "Every entry is balanced inside one database transaction.",
        "weakest_point": "There is no load test.", "comparison_target": None, "comparison_notes": "",
        "insufficient_context": False, "context_note": "",
    },
    PROJECT_INTERVIEW_QUESTIONS_SYSTEM_PROMPT: lambda asked: {"questions": [
        {"question": "How do you keep both sides of an entry consistent?", "grounded_in": "PostgreSQL", "difficulty": "medium"},
        {"question": "What would break first at ten times the traffic?", "grounded_in": "FastAPI", "difficulty": "hard"}]},
    COHERENCE_SYSTEM_PROMPT: lambda asked: {
        "argued_role": "Backend Engineer", "positioning_statement": "A backend engineer who ships tested Python services.",
        "strengths_for_this_story": ["The internship and ledger-api tell the same story."],
        "weakens_the_story": ["The teaching role says nothing about engineering."],
        "recommended_cuts": ["Shorten the teaching entry to one line."],
        "recommendation": "Lead with ledger-api, then the internship.",
    },
    RESUME_NARRATIVE_SYSTEM_PROMPT: lambda asked: {
        "summary": "A clear, single-column resume. The Brightline bullets are specific, but two lines have no result.",
        "strengths": ["Names real technologies in context.", "The latency bullet has a number."],
        "top_priority_fixes": ["Say what changed because of the API work.", "Drop the generic closing line."],
    },
    RESUME_REWRITES_SYSTEM_PROMPT: lambda asked: {"rewrites": [
        {"bullet_id": item["bullet_id"], "rewrite": "Sped up the reporting API used by the finance team.",
         "rationale": "Starts with what you did. Add the time saved if you know it."}
        for item in (asked if isinstance(asked, list) else asked.get("bullets", []))]},
    IDENTITY_SYNTHESIS_SYSTEM_PROMPT: lambda asked: {
        "headline": "Backend engineer with one strong service",
        "summary": "Python and PostgreSQL are shown on the resume and in code. Infrastructure is the thinnest area.",
        "strongest_signals": [{"statement": "Python is backed by the resume and two repositories.", "kind": "fact",
                               "grounded_in": "Resume and GitHub"}],
        "biggest_gaps": [{"statement": "Nothing shows Kubernetes.", "kind": "fact", "grounded_in": "Latest job match"}],
        "contradictions": ["Redis is on the resume but not in any repository."],
        "recommended_focus": "Deploy ledger-api to a small Kubernetes cluster and write it up.", "freshness_note": "",
    },
    ROLE_FIT_SYSTEM_PROMPT: lambda asked: {"role_fit": [
        {"role": "Backend Engineer", "rating": 4, "rationale": "Python, FastAPI and PostgreSQL are shown at work and in code."},
        {"role": "Frontend Engineer", "rating": 2, "rationale": "React appears in one project, with little CSS."},
        {"role": "Full Stack Engineer", "rating": 3, "rationale": "Strong on the server, thinner in the browser."},
        {"role": "AI/ML Engineer", "rating": 1, "rationale": "Nothing shows machine learning work yet."},
        {"role": "DevOps / Platform", "rating": 2, "rationale": "Docker and one CI pipeline, but no deployments."},
    ]},
    WEEKLY_BRIEF_SYSTEM_PROMPT: lambda asked: {
        "headline": "Steady practice, resume unchanged", "whats_changed": ["Six more problems solved."],
        "biggest_leverage_move": "Practise two system design questions.",
    },
    INTERPRETATION_SYSTEM_PROMPT: lambda asked: {
        "executive_summary": "Your backend work covers most of this role. Kubernetes is the most important gap.",
        "role_focus": ["Python services", "Relational data", "Running software in production"],
        "strengths": ["Python is shown in work and in code.", "PostgreSQL is used in the internship and ledger-api."],
        "risks": ["Kubernetes is required and nothing shows it."],
    },
    ANSWER_PLAN_SYSTEM_PROMPT: lambda asked: {
        "question_type": "behavioral", "blueprint_used": asked.get("preselected_blueprint", "behavioral_default"),
        "competencies": ["ownership"], "stories_used": [LEDGER],
        "sections": [{"label": "Situation", "content": "ledger-api needed balanced entries"}],
        "cited_evidence": [{"source": LEDGER, "fact": "Built a double-entry ledger service in Python and FastAPI."}],
        "follow_up_questions": ["What would you change now?", "How did you test it?", "Who used it?"],
        "coaching": [{"focus": "Result", "note": "End on what changed."}, {"focus": "Length", "note": "Two minutes."},
                     {"focus": "Detail", "note": "Name the trade-off."}],
        "insufficient_context": False, "context_note": "", "claims_needing_verification": [],
    },
    PROSE_GENERATION_SYSTEM_PROMPT: lambda asked: {
        "answer": "I built a small service that keeps accounts balanced. The hard part was making sure that both sides "
                  "of an entry were saved together, so I put them in one transaction and tested that rule first.",
        "answer_short": "I built a service that keeps accounts balanced, and tested that rule first.",
    },
}


class DemoModel(StandInModel):
    """The journey's stand-in with more to say. `delay` makes waiting visible."""

    def __init__(self, delay: float = 0.0):
        super().__init__()
        self.delay = delay

    async def __call__(self, **request):
        await asyncio.sleep(self.delay)
        system, user = unfenced(request)
        if system not in ANSWERS:
            return await super().__call__(**request)
        try:
            asked = json.loads(user)
        except ValueError:
            asked = user
        return reply(ANSWERS[system](asked))
