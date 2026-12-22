"""Checks a running Polaris end to end: sign in, upload a resume, add a job,
make a tailored resume and an interview kit. Exits non-zero at the first failure.

    cd backend
    uv run python ../scripts/smoke_test.py http://localhost:8000

It makes a new account and deletes it afterwards. Where new accounts must
confirm their email before using AI (the default), set SMOKE_EMAIL and
SMOKE_PASSWORD to a confirmed account kept only for this: the made-up resume and
job are added to it, and it is not deleted.

The model is whatever the server is set up with, so each run spends some of its
quota.
"""
import io
import os
import sys
import time
import uuid

import docx
import httpx

TIMEOUT_SECONDS = 300
RESUME = [
    "Sam Example", "Experience", "Backend Intern, Example Labs, Jun 2025 - Aug 2025",
    "Built a REST API in Python and FastAPI", "Added PostgreSQL indexes to speed up reports",
    "Projects", "Ledger: a budgeting service in Python with Docker", "Education",
    "BSc Computer Science, Example University, 2026", "Skills", "Python, FastAPI, PostgreSQL, Docker",
]
JOB = (
    "Backend Engineer at Example Corp. You will build REST APIs in Python, design PostgreSQL "
    "schemas and ship services in Docker. Kubernetes experience is a plus."
)


class SmokeFailure(Exception):
    pass


def resume_file() -> bytes:
    document = docx.Document()
    for line in RESUME:
        document.add_paragraph(line)
    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def call(client: httpx.Client, step: str, method: str, url: str, **options) -> httpx.Response:
    """The request's answer, waiting for it if it runs as a background job."""
    response = client.request(method, url, **options)
    if response.status_code == 202:
        job_url = f"/background-jobs/{response.json()['job_id']}"
        deadline = time.monotonic() + TIMEOUT_SECONDS
        while True:
            if time.monotonic() > deadline:
                raise SmokeFailure(f"{step}: not finished after {TIMEOUT_SECONDS}s")
            time.sleep(2)
            job = client.get(job_url).json()
            if job.get("status") == "succeeded":
                print(f"ok  {step}")
                return httpx.Response(200, json=job["result"])
            if job.get("status") == "failed":
                raise SmokeFailure(f"{step}: {job.get('error_status')} {job.get('error_detail')}")
    if response.status_code >= 300:
        raise SmokeFailure(f"{step}: {response.status_code} {response.text[:300]}")
    print(f"ok  {step}")
    return response


def run(client: httpx.Client) -> None:
    email, password = os.environ.get("SMOKE_EMAIL"), os.environ.get("SMOKE_PASSWORD")
    made_account = not (email and password)

    call(client, "ready", "GET", "/ready")
    if made_account:
        email, password = f"smoke-{uuid.uuid4().hex}@example.com", uuid.uuid4().hex
        account = call(client, "register", "POST", "/auth/register",
                       json={"first_name": "Smoke", "email": email, "password": password}).json()
    else:
        account = call(client, "sign in", "POST", "/auth/login",
                       json={"email": email, "password": password}).json()
    client.headers["Authorization"] = f"Bearer {account['access_token']}"

    try:
        if account["user"]["needs_email_confirmation"]:
            raise SmokeFailure("This server needs a confirmed account: set SMOKE_EMAIL and SMOKE_PASSWORD.")
        call(client, "upload resume", "POST", "/resume/upload", files={"file": (
            "smoke.docx", resume_file(),
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document")})
        job = call(client, "add job", "POST", "/job-intelligence/analyze", json={"raw_text": JOB}).json()
        job_id = job["job_intelligence"]["id"]
        made = call(client, "tailored resume", "POST", f"/tailored-resumes/{job_id}").json()["resume"]
        call(client, "export PDF", "GET",
             f"/tailored-resumes/{job_id}/versions/{made['version']}/export?format=pdf")
        kit = call(client, "interview kit", "POST", f"/interview/kits/{job_id}").json()["kit"]
        if not kit["questions"]:
            raise SmokeFailure("interview kit: no questions")
    finally:
        if made_account:
            call(client, "delete account", "DELETE", "/account", json={"password": password})


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    with httpx.Client(base_url=sys.argv[1].rstrip("/"), timeout=TIMEOUT_SECONDS) as client:
        try:
            run(client)
        except (SmokeFailure, httpx.HTTPError) as e:
            print(f"FAIL {e}", file=sys.stderr)
            return 1
    print("Smoke test passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
