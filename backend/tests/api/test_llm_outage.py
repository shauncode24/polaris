"""Stage H's gate: whatever goes wrong with the model, no request and no
background job ends in a 500. Every route that can reach the model is called
under each kind of failure. Real database; the model, GitHub and LeetCode are
stood in for.
"""
import ast
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

import pytest
from openai import RateLimitError
from sqlalchemy import select

from app.core import llm, locks
from app.models.background import BackgroundJob
from app.models.facts import Experience, Project
from app.models.github_analysis import GithubProjectAnalysis
from app.models.inference import InterviewResponse
from app.services.background import jobs
from app.services.leetcode import leetcode_sync
from tests.api.journey.world import leetcode_profile, stand_in_github
from tests.api.test_evidence import auth, run
from tests.api.test_job_library import add_goal, add_job, new_user
from tests.llm_stub import api_error, reply

def raising(error):
    async def model(**request):
        raise error
    return model


def answering(content):
    async def model(**request):
        return reply(content)
    return model


# The kinds of failure the app handles differently. (test_llm.py shows that every
# error the client library raises is one of these.)
OUTAGES = {
    "unavailable": raising(api_error(RateLimitError, 429)),
    "client breaks": raising(RuntimeError("provider detail that users must not see")),
    "unusable reply": answering({"unexpected": True}),
}


@pytest.fixture
def owner(seeded, monkeypatch):
    """A user with enough data for every route to reach its work."""
    stand_in_github(monkeypatch.setattr)
    monkeypatch.setattr(locks, "RETRY_SECONDS", 0.05)  # refreshes queue for one lock

    async def profile(username, *args, **kwargs):
        return leetcode_profile()
    monkeypatch.setattr(leetcode_sync, "fetch_leetcode_profile", profile)

    async def pdf_text(raw_bytes):
        return "Backend Engineer. Python and Kubernetes required."
    monkeypatch.setattr("app.api.resume.extract_text_from_pdf_bytes", pdf_text)
    monkeypatch.setattr("app.api.job_intelligence.extract_text_from_pdf_bytes", pdf_text)

    user = new_user()
    user.job_id = add_job(user, "Backend Engineer", ["python", "kubernetes"])
    user.goal_id = add_goal(user, "Backend", user.job_id)

    async def seed(db):
        project = await db.scalar(select(Project).where(Project.user_id == user.id))
        # Names no cache has seen, so that classifying them needs the model.
        project.github_repo_name, project.stack = "ledger", ["python", f"Tool{uuid.uuid4().hex[:8]}"]
        db.add(Experience(user_id=user.id, resume_id=user.resume_id, role="Engineer", company="Acme",
                          stack=[f"Tool{uuid.uuid4().hex[:8]}"],
                          bullets=["Responsible for the Python services of the team"]))
        db.add(GithubProjectAnalysis(
            user_id=user.id, repo_name="ledger", category="Backend", technologies=["python"],
            capabilities=[], computed_at=datetime.now(timezone.utc), repo_created_at=datetime.now(timezone.utc),
        ))
        answered = InterviewResponse(
            user_id=user.id, question="Tell me about yourself", question_type="behavioral",
            response_json={}, session_id=uuid.uuid4(), created_at=datetime.now(timezone.utc),
        )
        db.add(answered)
        await db.commit()
        user.project_id, user.response_id = project.id, answered.id
    run(seed)
    return user


class Caller:
    def __init__(self, client, user):
        self.client, self.headers, self.broken = client, auth(user.id), []

    def __call__(self, method, path, **kwargs):
        """The body of the answer, waiting for it if it runs in the background."""
        response = self.client.start(method, path, headers=self.headers, **kwargs)
        status, body = response.status_code, response.text
        result = response.json() if response.headers.get("content-type", "").startswith("application/json") else None
        if status == 202:
            deadline = time.monotonic() + 60
            job = {"status": "running"}
            while job["status"] == "running" and time.monotonic() < deadline:
                time.sleep(0.02)
                job = self.client.get(f"/background-jobs/{result['job_id']}", headers=self.headers).json()
            assert job["status"] != "running", f"{path} did not finish"
            status = job["error_status"] or 200
            body, result = str(job["error_detail"] or job["result"]), job["result"]
        if status == 500 or jobs.FAILED_MESSAGE in body or "provider detail" in body:
            self.broken.append(f"{method} {path} -> {status}: {body[:200]}")
        return result if status < 400 else None


def call_everything(call, user):
    job, project = user.job_id, user.project_id
    pdf = {"file": ("cv.pdf", b"%PDF-1.4 stub", "application/pdf")}

    call("POST", "/resume/upload", files=pdf)
    call("POST", "/job-intelligence/analyze", json={"raw_text": "Backend Engineer. Python required."})
    call("POST", "/job-intelligence/analyze-pdf", files=pdf)
    call("POST", "/linkedin/ingest", json={"raw_text": "Engineer at Acme"})
    call("POST", "/sync/github", json={"username": "someone", "token": "stand-in"})
    call("POST", "/sync/leetcode", json={"username": "someone"})
    call("POST", "/sync/leetcode/manual", json={"tag_counts": {f"topic-{uuid.uuid4().hex[:8]}": 3}})
    call("POST", "/sync/leetcode/review")
    call("POST", "/github/review")
    call("GET", "/resume/workspace")
    call("POST", "/resume/analyze")
    call("POST", "/resume/review")
    call("GET", "/resume/coherence?regenerate=true")
    call("GET", f"/jobs/by-intelligence/{job}?regenerate=true")
    call("POST", f"/goals/{user.goal_id}/plan")
    call("POST", "/identity/refresh")
    call("POST", "/identity/weekly-brief/refresh")
    call("POST", "/interview/ask", json={"question": "Tell me about yourself"})
    call("POST", "/interview/correct",
         json={"parent_response_id": str(user.response_id), "correction": "I was one of three"})
    call("GET", "/projects/portfolio-narrative?regenerate=true")
    call("GET", f"/projects/{project}/claim-audit?regenerate=true")
    call("GET", f"/projects/{project}/intelligence")
    call("GET", f"/projects/{project}/interview-questions?regenerate=true")
    call("POST", f"/tailored-resumes/{job}")
    kit = call("POST", f"/interview/kits/{job}")
    assert kit, "a kit is made even without the model"
    version, question = kit["kit"]["version"], kit["kit"]["questions"][0]["id"]
    call("POST", f"/interview/kits/{job}/versions/{version}/evidence")
    call("POST", f"/interview/questions/{question}/attempts", json={"answer": "I built the service in Python."})


def jobs_of(user) -> list[BackgroundJob]:
    async def go(db):
        return list((await db.scalars(select(BackgroundJob).where(BackgroundJob.user_id == user.id))).all())
    return run(go)


def kinds_in_the_code() -> set[str]:
    """The kind of every background job a route starts."""
    found = set()
    for path in (Path(__file__).resolve().parents[2] / "app" / "api").glob("*.py"):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8-sig"))):
            if isinstance(node, ast.Call) and getattr(node.func, "id", None) == "run_in_background":
                if path.name != "background_jobs.py":
                    found.add(node.args[1].value)
    return found


@pytest.mark.parametrize("outage", [*OUTAGES, "no key"])
def test_no_outage_ends_in_a_server_error(client, owner, monkeypatch, outage):
    if outage == "no key":
        monkeypatch.setattr(llm, "API_KEY", "")
    else:
        monkeypatch.setattr(llm, "chat_completion", OUTAGES[outage])
    call = Caller(client, owner)

    call_everything(call, owner)

    # Refreshes the app starts by itself must hold up too.
    deadline = time.monotonic() + 60
    while any(job.status == "running" for job in jobs_of(owner)) and time.monotonic() < deadline:
        time.sleep(0.05)
    started = jobs_of(owner)
    call.broken += [f"job {job.kind} -> {job.error_status}" for job in started
                    if job.error_status == 500 or job.status == "running"]

    assert not call.broken, "\n".join(call.broken)
    missed = kinds_in_the_code() - {job.kind for job in started}
    assert not missed, f"add the routes for these jobs to call_everything: {missed}"
