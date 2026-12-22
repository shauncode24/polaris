# Polaris readiness audit (UI excluded)

Audited 2026-12-23 at commit `4e0431d`. Sections 1 to 7 describe the code **as audited**;
section 0 says what has been fixed since.

## 0. Status after the fixes

Phases P1 to P10 are done. Estimate now: **about 90%** (deployment about 60%).

| Check | Result |
|---|---|
| Backend tests | 1394 of 1394 pass |
| Migrations up, down to base, up again, model check | Pass |
| Frontend lint, unused code, build | Pass; main script 271 kB, pages loaded on demand |
| `npm audit` | 0 findings |
| `pip-audit` | 1 finding: `pillow` 13.0.0, with no fixed release listed |
| Smoke test | Passes against a local server with a stand-in model |
| Compose file | Valid (`docker compose config`) |

**Not verified:** the new Docker images were not built and nginx was not run (Docker stopped
responding); the CI workflow has not run;
the real model, GitHub, LeetCode, mail and Neon were not exercised. Tests ran on PostgreSQL 16,
while CI and Compose use 17.

Still open: items marked "yours" in section 6, the decisions at the end of section 7, formatting
and error tracking.

**After the audit** the interface was rebuilt, page by page, and gained unit and browser tests; see
steps 54 to 57 of [the plan](docs/implementation-plan.md).

## 1. Overall completion: about 80%

| Area | Estimate | Why |
|---|---|---|
| v1 features (four pillars, four sources) | ~95% | All wired end to end. Verified with a stand-in model; little has run against the real one. |
| Reliability and security | ~80% | Auth, ownership, rate limits, LLM failure handling and migrations up are solid. Input validation, sync error handling and config checks have real holes. |
| Deployment and operations | ~25% | No production images, database service, readiness check, working CI or hosting. |

The estimate is a judgement weighted toward features, not a measurement.

## 2. Feature status

| Feature | Status | Evidence / blocker |
|---|---|---|
| Email, password and Google sign-in, sessions, reset, confirmation | Partial | `services/auth/*`. Email is case-sensitive at sign-in (3.2). No real mail service tried. |
| Resume upload (PDF, DOCX), extraction | Complete | `api/resume.py`, `services/resume/ingestion.py` |
| GitHub sync | Partial | Network errors and rate limits mishandled (3.4, 3.5); removed repos linger (3.6). |
| LeetCode sync and manual entry | Partial | No bounds on manual entry (3.3); non-JSON reply crashes (3.7). |
| LinkedIn paste import | Complete | `services/linkedin/linkedin_ingestion.py` |
| Unified evidence record, review, provenance | Complete | `api/profile.py`, `services/evidence/*` |
| Job analysis, library, compare, primary target | Complete | `api/job_intelligence.py` |
| Skill gap tied to evidence | Complete | `api/jobs.py`, `services/skill_gap/*` |
| Tailored resume, grounding, PDF/DOCX export | Complete | `api/tailored_resumes.py`, `services/resume/*`. PDF is A4 and Latin-family scripts only, by design. |
| Interview kit, practice, study plan | Complete | `api/interview_kits.py`, `services/interview/*` |
| Interview coach (typed questions) | Complete | `api/interview.py` |
| Resume analysis, review, coherence, evolution | Complete | `api/resume.py` |
| Projects intelligence, claim audit, ranking | Partial | Capability tables are never written (4). |
| Goals and career plan | Complete | `api/career.py` |
| Identity and weekly brief | Complete | `api/identity.py` |
| Account export and deletion | Complete | `api/account.py` |
| Background jobs, daily AI limit | Complete | In-process: a restart fails running jobs, so run one server process. |
| Certificates as evidence | Missing | Read in six places, no way to create one. |
| Personal notes in the planner | Missing | `Note` is read, never written. |
| "Add to resume" actions | Missing | `alert("... coming soon")` in two components. |
| CI | Partial | No Postgres, so database tests are skipped. |
| Deployment | Missing | Plan steps 13 and 58 to 67. |

## 3. Broken or stubbed implementations

"Reproduced" means triggered against a throwaway database.

| # | Where | Problem | How known |
|---|---|---|---|
| 3.1 | `.env`, `core/settings.py:71` | `JWT_SECRET` is the public placeholder from `.env.example`, and startup accepts it. Anyone with the repository can forge tokens. | Compared values |
| 3.2 | `services/auth/auth_service.py:21,49` | `Casey@x.com` cannot sign in as `casey@x.com`, and a second account can be registered for the same address. | Reproduced |
| 3.3 | `schemas/auth.py`, `schemas/career_planner/career_plan.py`, `schemas/leetcode/leetcode_sync.py` | 500 on a 300-character first name, a 100,000-character or NUL-byte goal title, or a long LeetCode tag. Blank names, blank titles and negative solve counts are saved. | Reproduced |
| 3.4 | `services/github/github_sync.py`, `github_client.py` | A connection failure ends as a generic 500 "Something went wrong". | Reproduced |
| 3.5 | `services/github/github_client.py:64-290` | A rate-limited per-repository call returns empty data (no languages, README, tests or PRs). It is saved and cached by commit, so it persists. | Code |
| 3.6 | `services/github/github_sync.py:47,400` | Snapshots of deleted repos are never removed: each sync reports them removed again, and counts and language totals keep including them. | Code |
| 3.7 | `services/leetcode/leetcode_client.py:122` | An HTML reply (bot block) raises `JSONDecodeError`, not the handled error, so the manual-entry fallback never appears. | Reproduced |
| 3.8 | `app/main.py` | An unhandled 500 has no CORS header, so the browser shows it as a network failure. No request ID. | Reproduced |
| 3.9 | `migrations/versions/c3d4e5f6a7b8_add_job_intelligence.py:80` | `alembic downgrade base` fails: drops a constraint that does not exist. Rollback past this revision is impossible. | Reproduced |
| 3.10 | `api/resume.py:95`, `services/auth/auth_service.py:65` | DOCX parsing and Google token verification block the event loop. | Code |
| 3.11 | `components/leetcode/TopicBreakdown.jsx:15`, `components/resume/CoverageGapsPanel.jsx:24,28` | "Coming soon" alerts, although the Tailored Resume page exists. | Code |
| 3.12 | `app/main.py` | `/docs` and `/openapi.json` are public in every environment; `/health` does not check the database. | Reproduced / code |
| 3.13 | `app/main.py:25` | Body limit trusts `Content-Length`; a chunked request is read in full. | Code |

## 4. Dead or disconnected wiring

- **Tables never written:** `certificates`, `notes`, `capabilities`, `project_capabilities`. "Capabilities evidenced" is therefore always 0.
- **Settings read but unused:** `GITHUB_TOKEN`, `GITHUB_USERNAME`, `LEETCODE_USERNAME`.
- **Documented but unused:** `ENVIRONMENT`, `API_BASE_URL`, `POSTGRES_*` (no database service).
- **Used but undocumented:** `INTERVIEW_TIMEOUT_SECONDS`, `INTERVIEW_CLASSIFY_TIMEOUT_SECONDS`, `MAX_UPLOAD_BYTES`, `MAX_PASTE_TEXT_CHARS`, `MAX_REQUEST_BODY_BYTES`.
- **Left in your `.env`:** `OLLAMA_*`, `GEMINI_*`, `GOOGLE_API_KEY`, `GOOGLE_CLIENT_SECRET`, `JWT_EXPIRE_MINUTES`.
- **Endpoints the frontend never calls:** `GET /projects/link-suggestions`, `GET /identity/profile`, `POST /identity/{id}/invalidate`.
- **Test-only module:** `services/projects/curation.py`.
- **Dangerous script:** `app/scripts/clear_db.py` truncates whatever `DATABASE_URL` points at.
- **Placeholder test:** `tests/test_placeholder.py`.

## 5. Verification results

| Check | Result |
|---|---|
| Backend tests | Pass, 1365 of 1365 (on a local PostgreSQL 16) |
| `alembic upgrade head` on an empty database | Pass, single head `e7b2c9d4f6a8` |
| `alembic check` (models match migrations) | Pass |
| `alembic downgrade base` | **Fail** (3.9) |
| Frontend `lint`, `unused` | Pass |
| Frontend build | Pass; one 650 kB script |
| Frontend `format:check` | **Fail**, about 343 files (formatting was undone by choice; not in CI) |
| Typecheck | None configured |
| Frontend tests | None exist |
| Backend Docker image | Builds; runs as root |
| `npm audit` | 7 vulnerabilities (1 critical, 4 high, 1 moderate, 1 low) |
| `pip-audit` | 17 findings in 8 packages: `certifi`, `cryptography`, `dnspython`, `ecdsa`, `pillow`, `pyasn1`, `python-jose`, `urllib3` |
| CI run history | Not checked (`gh` is not installed) |
| Real model, GitHub, LeetCode, mail, Neon | Not exercised |

## 6. Remaining work

### Must fix before launch
1. Replace the placeholder `JWT_SECRET` and refuse weak ones (3.1).
2. Email capitals, input limits, CORS on errors (3.2, 3.3, 3.8).
3. GitHub and LeetCode failure handling (3.4 to 3.7).
4. Vulnerable packages.
5. CI that runs the database tests.
6. Production images, database service, readiness check.
7. Yours: back up and migrate Neon, choose hosting, set up mail, settle the model plan and budget, privacy policy and terms, one run with the real model.

### Should fix
Migration downgrade (3.9), blocking calls (3.10), API docs in production and body limit (3.12, 3.13), "coming soon" actions, unused settings, README and environment table, smoke test, script splitting.

### Nice to have
Error tracking, frontend component and browser tests, formatting, accessibility, removing unused tables and endpoints.

## 7. Implementation plan

One commit per phase. Layers: BE backend, FE frontend (no redesign), OPS build and delivery.

| Phase | Layer | Work | Files | Done when | Needs |
|---|---|---|---|---|---|
| P1 | BE | Secret strength check; new local secret | `core/settings.py`, `.env`, tests | Startup refuses the placeholder | |
| P2 | BE | Email capitals, input limits, data errors as 400, CORS and request ID on 500 | `services/auth`, `schemas`, `main.py` | Probes return 4xx | |
| P3 | BE | GitHub/LeetCode errors, rate limits, removed repos, blocking calls | `services/github`, `services/leetcode`, `api/resume.py` | New tests pass | |
| P4 | BE | Fix downgrade | that migration | Down to base and up again | |
| P5 | BE | `/ready`, hide docs in production, body limit, unused settings | `main.py`, `settings.py` | New tests pass | |
| P6 | BE/FE | Upgrade vulnerable packages; PyJWT for `python-jose` | `pyproject.toml`, `package.json`, locks | Audits clean, tests pass | |
| P7 | FE | Real "add to resume" links; load pages on demand | components, `App.jsx` | Build under 500 kB per script | |
| P8 | OPS | Production images, local database service | `infra/`, `docker-compose.yml` | Images build and serve | P2, P5 |
| P9 | OPS | CI on Linux with Postgres; remove placeholder test | workflow | Same commands pass locally | P4 |
| P10 | OPS | Smoke test script, README, environment table | `scripts/`, docs | Smoke test passes locally | P5, P8 |
| Later | you | Neon, hosting, mail, domain, budget, legal, real-model run, beta | | | |
| Separate | UI | Redesign (step 54c), accessibility and mobile (55), component tests (57) | | | Outside this audit |

**Waiting on your decision:** drop the unused tables or build certificates and notes; `curation.py`; `clear_db.py`; the three unused endpoints; formatting the frontend.
