"""Runs the real app on a throwaway database, with the model, GitHub and LeetCode
stood in for. For looking at filled pages and for the browser tests.

    cd backend
    $env:TEST_DATABASE_URL = "postgresql://test:test@localhost:55432/polaris_test"
    uv run python -m tests.demo.server

Everything in that database is dropped first. Sign in as asha.rao@example.com,
password a-demo-password. DEMO_PORT (8010), DEMO_ORIGIN (http://localhost:5174)
and DEMO_MODEL_SECONDS (0.2, how long each model call takes) can be set.
"""
import asyncio
import io
import os
import threading
import time
from datetime import datetime, timezone

ORIGIN = os.environ.get("DEMO_ORIGIN", "http://localhost:5174")
PORT = int(os.environ.get("DEMO_PORT") or 8010)

if not os.environ.get("TEST_DATABASE_URL"):
    raise SystemExit("Set TEST_DATABASE_URL to a throwaway database whose name contains 'test'.")

# The test environment: safe settings, and a refusal of any database not for tests.
from tests import conftest  # noqa: E402,F401

os.environ["FRONTEND_ORIGIN"] = ORIGIN

import httpx  # noqa: E402
import uvicorn  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from docx import Document  # noqa: E402

from app.core import llm  # noqa: E402
from app.core.settings import settings  # noqa: E402
from app.main import app  # noqa: E402
from app.services.github import github_sync  # noqa: E402
from app.services.leetcode import leetcode_sync  # noqa: E402
from tests.api.conftest import BACKEND_DIR, _reset_schema  # noqa: E402
from tests.demo import people  # noqa: E402
from tests.demo.model import DemoModel  # noqa: E402


def stand_in() -> None:
    llm.API_KEY = "demo-key"
    llm.chat_completion = DemoModel(float(os.environ.get("DEMO_MODEL_SECONDS") or 0.2))
    settings.require_confirmed_email = False

    def by_repo(table, default=None):
        async def answer(client, username, repo_name, *rest):
            return table.get(repo_name, default)
        return answer

    async def repos(client, username, token):
        return people.REPOS

    async def file(client, username, repo_name, path, token):
        return people.REQUIREMENTS.get(repo_name) if path == "requirements.txt" else None

    async def path_exists(client, username, repo_name, path, token):
        return repo_name == "ledger-api" and path == "Dockerfile"

    async def last_commit(client, username, repo_name, token):
        pushed = next(repo["pushed_at"] for repo in people.REPOS if repo["name"] == repo_name)
        return {"sha": f"sha-{repo_name}", "date": datetime.fromisoformat(pushed)}

    async def recent_commits(client, username, repo_name, *rest, **options):
        return []

    async def leetcode(username, *args, **kwargs):
        return people.LEETCODE

    main = {"ledger-api": True}
    for name, answer in {
        "fetch_repos": repos, "fetch_languages": by_repo(people.LANGUAGES, {}),
        "fetch_commit_count_last_30d": by_repo(people.COMMITS, 0),
        "fetch_readme_exists": by_repo({**main, "study-planner": True}, False),
        "fetch_ci_config_exists": by_repo(main, False), "fetch_repo_tree": by_repo(people.FILES, []),
        "fetch_repo_file": file, "fetch_repo_path_exists": path_exists, "fetch_last_commit_info": last_commit,
        "fetch_recent_commits": recent_commits, "fetch_pull_request_stats": by_repo({}, {}),
        "fetch_user_commit_count_capped": by_repo({}, 0),
    }.items():
        setattr(github_sync, name, answer)
    github_sync.is_eligible_for_architecture_pass = lambda **kwargs: False
    leetcode_sync.fetch_leetcode_profile = leetcode


def fill(base_url: str) -> None:
    """Asha's account, made through the same requests the pages send."""
    with httpx.Client(base_url=base_url, timeout=60) as client:
        def call(method, url, **options):
            response = client.request(method, url, **options)
            if response.status_code == 202:
                while True:
                    job = client.get(f"/background-jobs/{response.json()['job_id']}").json()
                    if job["status"] in ("succeeded", "failed"):
                        break
                    time.sleep(0.2)
                if job["status"] == "failed":
                    raise RuntimeError(f"{method} {url}: {job}")
                return job["result"]
            if response.status_code >= 300:
                raise RuntimeError(f"{method} {url}: {response.status_code} {response.text[:300]}")
            return response.json()

        account = call("POST", "/auth/register", json={
            "first_name": "Asha", "last_name": "Rao", "email": people.EMAIL, "password": people.PASSWORD})
        client.headers["Authorization"] = f"Bearer {account['access_token']}"

        document, file = Document(), io.BytesIO()
        for line in people.RESUME_LINES:
            document.add_paragraph(line)
        document.save(file)
        call("POST", "/resume/upload", files={"file": (
            "asha-rao-resume.docx", file.getvalue(),
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document")})
        call("POST", "/sync/github", json={"username": "asharao-dev", "token": "demo-token"})
        call("POST", "/sync/leetcode", json={"username": "asha_r"})
        call("POST", "/linkedin/ingest", json={"raw_text": people.LINKEDIN_TEXT})
        ids = [call("POST", "/job-intelligence/analyze", json={"raw_text": people.job_text(company)})
               ["job_intelligence"]["id"] for company in reversed(people.JOBS)]
        for job_id in ids:
            call("GET", f"/jobs/by-intelligence/{job_id}")
        primary = ids[-1]
        call("PUT", f"/job-intelligence/{primary}/primary")
        call("POST", f"/tailored-resumes/{primary}")
        call("POST", f"/interview/kits/{primary}")
        call("POST", "/goals", json={
            "title": "Become a strong Backend Engineer candidate at Northwind Labs", "priority": "High",
            "job_intelligence_id": primary})


def main() -> None:
    asyncio.run(_reset_schema())
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    command.upgrade(config, "head")
    stand_in()

    def when_up():
        base_url = f"http://127.0.0.1:{PORT}"
        for _ in range(150):
            try:
                if httpx.get(f"{base_url}/ready").status_code == 200:
                    break
            except httpx.HTTPError:
                pass
            time.sleep(0.2)
        try:
            fill(base_url)
        except Exception as error:  # say so, and stop: a half-filled account misleads
            print(f"DEMO FAILED: {error}", flush=True)
            os._exit(1)
        print(f"DEMO READY {base_url}", flush=True)

    threading.Thread(target=when_up, daemon=True).start()
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="warning")


if __name__ == "__main__":
    main()
