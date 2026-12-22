# Actions needed from you

Things I can't do or shouldn't decide for you. Ordered by when they matter. Tick them off as you go.

## Now

- [ ] **After the readiness fixes** (see `READINESS_AUDIT.md`): run `uv sync` in `backend/` and `npm install` in `frontend/`, then sign in again (your `JWT_SECRET` was the public example and has been replaced). Do the same replacement on any other machine or server.
- [ ] **Click through the pages once.** They are now loaded one at a time; check that none looks different from before.
- [ ] **Build the two images** once Docker is working again (commands under "Deployment" in the README). They haven't been built.
- [ ] **Check the CI run** on your next push: the backend tests now run on Linux with a database, which has not been tried.
- [ ] **Remove the leftover test container** when Docker responds: `docker rm -f polaris-audit-pg`.
- [ ] **Delete the unused lines in `.env`** if you like: `OLLAMA_*`, `GEMINI_*`, `GOOGLE_API_KEY`, `GOOGLE_CLIENT_SECRET`, `JWT_EXPIRE_MINUTES`, `GITHUB_TOKEN`, `GITHUB_USERNAME`, `LEETCODE_USERNAME`, `API_BASE_URL`.
- [ ] **Decide:** drop the never-written tables (`certificates`, `notes`, `capabilities`) or build what fills them; keep or delete `services/projects/curation.py`, `app/scripts/clear_db.py` and the three endpoints the app never calls.

- [x] **Commit Phase 1 and Stage C.** Done.
- [x] **Commit step 21.** Done.
- [x] **Commit step 22.** Done.
- [x] **Commit step 23.** Done.
- [x] **Commit step 24.** Done.
- [x] **Commit step 25.** Done.
- [x] **Commit step 26.** Done.
- [x] **Commit the password fix.** Done. Run `uv sync` from `backend/` on any other machine that runs the app.
- [x] **Commit step 27.** Done.
- [x] **Commit step 28.** Done.
- [x] **Commit step 29.** Done.
- [x] **Commit step 30.** Done.
- [x] **Commit the resume date fix.** Done.
- [x] **Commit step 31.** Done.
- [x] **Commit step 32.** Done.
- [x] **Commit step 33.** Done.
- [x] **Commit step 34.** Done.
- [x] **Commit step 35.** Done, with the skill spelling and contact detail fixes.
- [x] **Commit step 36.** Done.
- [x] **Commit step 37.** Done.
- [x] **Commit step 38.** Done.
- [x] **Commit step 39.** Done.
- [x] **Commit step 40.** Done.
- [x] **Commit step 41.** Done.
- [x] **Commit step 42.** Done.
- [x] **Commit step 43.** Done.
- [x] **Commit step 44.** Done.
- [x] **Commit step 45.** Done.
- [x] **Commit step 46.** Done.
- [x] **Commit step 47.** Done.
- [x] **Commit step 48.** Done.
- [x] **Commit step 49.** Done.
- [x] **Commit step 50.** Done.
- [x] **Commit step 51.** Done.
- [x] **Commit step 52.** Done.
- [x] **Approve the design** (step 53). Approved, without the backend items.
- [x] **Commit step 53.** Done.
- [x] **Commit step 54.** Done.
- [x] **Commit the design file update.** Done, with step 54a.
- [x] **Commit step 54a.** Done.
- [x] **Commit step 54b.** Done.
- [x] **Commit the Home area** (step 54c). Done.
- [ ] **Commit the My profile area** (step 54c). Run `git add -A` first: it adds and removes files.
- [ ] **Try My profile with your own data** (after migrating): check that role dates read as on your resume, that each skill's source badges are right, and try Confirm, Edit (including a graduation year), Hide and Restore. On Sources, press "Sync now" for GitHub and LeetCode. "Open details" on a project may use your AI allowance, as it does on the Projects page.
- [ ] **Look at Home with your own data** (after migrating). Check that the figures match My profile, that the next step is sensible, and open a few skills to see whether their sources are right. After any profile change Home says a job has no up-to-date match until you open that match; tell me if that happens too often to be useful.
- [ ] **Try the setup with your own data** (after migrating), from Home's "Finish setting up" or `/build-profile?step=welcome`: upload your resume, connect GitHub and LeetCode, review the items, add a job and generate both documents. In particular, check that the match score and top gaps look right: with the made-up test data the match was 0% and Python was listed as missing although it was on the test resume and in a test repository. The setup shows the same figure as My match and no backend code changed, but I didn't look into it.
- [ ] **Click through the app with your own data** after step 54, in light and dark and in a narrow window. Pages with real content are what I couldn't check: look for text that is hard to read and boxes that look wrong. Page contents keep their old arrangement until step 54c. Names have changed: Dashboard is now Home, Skill Gap is Jobs → My match, Job & Company Intel is Jobs → Your jobs, Career Planner is Goals and plan, and Settings is in the account menu at the bottom of the sidebar.
- [ ] **Change colours** if you want to: they are all in `frontend/src/theme.css`.
- [ ] **Format the frontend later** (the rest of step 52): easiest after the redesign (step 54c), which rewrites most of these files. Ask me, or run `npm run format` in `frontend/` and add the format check to CI.
- [ ] **Try the Resume page** (after migrating): press "Run Analysis", then "AI Review". There is now one score (ATS), and a rewrite may carry a "Check before using" note. Tell me whether those notes appear too often with real suggestions, and whether your score moved in a way that looks wrong.
- [ ] **Try the account page** (Settings in the sidebar): download your data and open `data.json`, and tell me if anything you expected is missing. Test deletion **only on a throwaway account**: it can't be undone.
- [ ] **Confirm your own account** after migrating. Existing password accounts count as unconfirmed, so AI features stop until you do (Google accounts are already confirmed). Press "Send it again" on the banner, then open the link. Until email is set up (next item), the link is printed in the backend's terminal.
- [ ] **Set up email** and try it: in `.env`, set `SMTP_HOST=smtp.gmail.com`, `SMTP_USERNAME` to your Gmail address and `SMTP_PASSWORD` to a Gmail "app password" (needs 2-step verification; enter it without spaces). Restart the backend, then sign up with a second address and use "Forgot your password?". Tell me if either email doesn't arrive or lands in spam. Never paste the password into chat.
- [ ] **Sign in again** after migrating: older sign-ins are no longer accepted. Open the app at `http://localhost:5173`, not `127.0.0.1`, or you'll be signed out on every reload. You can delete `JWT_EXPIRE_MINUTES` from `.env`; nothing reads it now.
- [ ] **Try the Interview Kit page** (after migrating): generate a kit for a real job, check the evidence on a few questions, practise two or three and open the study plan. Tell me which matches are wrong, how often "Thin evidence" is unfair, and whether the scores and feedback are useful.
- [ ] **Open a LeetCode topic link** such as https://leetcode.com/tag/dynamic-programming/ and tell me if it doesn't reach the topic's problems (the site refuses automated checks).
- [ ] **Open a downloaded resume in Microsoft Word and a PDF reader** and tell me what should look different. It is A4; say if you need US Letter. Run `uv sync` from `backend/` on any other machine first (ReportLab is new).
- [ ] **Try the Tailored Resume page** (after migrating): pick one of your jobs, generate, and accept, reject and edit a few lines. Tell me whether the confirmation warnings are too frequent with real suggestions, and what you miss being able to change (skills, job headings and removing a bullet aren't editable yet). Add your phone number and LinkedIn link under your name.
- [ ] **Try the AI features once the Groq allowance has reset:** upload a resume, add a job, open its Skill Gap page, generate a plan and ask an interview question. Most of these have not been run against the real model since step 25. If one shows a fallback or an "incomplete answer" message, send me the server's `llm label=...` log lines.
- [ ] **Back up the Neon database before migrating.** Use the Neon console (branch or snapshot). The migrations drop `job_descriptions` and the old tailoring cache and rewrite goals; the downgrade restores structure only, not data.
- [ ] **Apply the migrations to Neon.** From `backend/`: `uv run alembic upgrade head`. There are now seventeen new ones, applied in order: LinkedIn tables and `source` columns that the real database is currently missing (resume upload and LinkedIn need them), the job re-key, the unused-table drop, the evidence review columns, repo description/URL, the primary target flag, the background jobs table, the daily usage table, the tailored resumes table, the date wording columns, the contact detail columns, the tailoring cache drop, the interview kit tables, the kit evidence columns, the practice attempts table, the sign-in sessions table and the email confirmation column (sign-in fails without the contact detail columns, the sessions table and the confirmation column, and most AI features without the background jobs and daily usage tables). Expect the 2 legacy goals to lose their job link if their job can't be matched.
- [ ] **After migrating, re-sync GitHub once** (My profile → Sources, GitHub card). Repo descriptions and URLs are only stored from the next sync on, and GitHub-only projects are only created by a sync or a resume upload.
- [ ] **Re-sync LeetCode once.** Solved problems only count toward "data structures" and "algorithms" from the next sync on.
- [ ] **Upload your resume again once** (this also saves its dates; then paste your LinkedIn text again if you use it). Evidence rows saved by earlier uploads can be attached to the wrong role (a bug fixed in step 21). A fresh upload replaces them: older rows stop counting.
- [ ] **Paste your saved jobs in again.** Jobs analysed before step 22 keep their old skill names, and some may be missing requirements because the model's reply was cut off. A re-added job appears as a new entry; delete the old one from the library on the Job & Company Intel page.
- [ ] **Try the job library in the browser** (after migrating): set a primary target, compare two jobs, delete one, then open Career Planner and Interview Prep and check both start from the primary target.
- [ ] **Open the Skill Gap page for one job** and check that each requirement expands to the right projects and bullets, and that the severity labels read sensibly. Expect some scores to differ from before: re-uploads no longer inflate them, and unsupported resume claims are now discounted here too.
- [ ] **Decide what to do with `backend/app/scripts/clear_db.py`.** It truncates every table in whatever `DATABASE_URL` points at (currently Neon). I left it. Options: delete it, or make it refuse to run unless the database name contains `test`.
- [ ] **Remove the throwaway test database when you're done:** `docker rm -f polaris-test-pg`. The container is stopped; Docker Desktop was started for the step 54a check and is still running.

## Decisions I'm waiting on

- [x] **Design items that need backend work** (step 53). Decided: all nine are left out of the redesign.
- [x] **Jobs page designs** (needed before step 54c). Settled: they are in the updated design file.
- [x] **Should GitHub and LeetCode count towards "Finish setting up"?** Decided with the Home area: yes, all six items count, so the card stays until each is done.
- [x] **Today's tasks on Home.** Decided: the goal only. Showing a saved plan's tasks needs a new read-only backend route; ask if you want it later.
- [ ] **Toasts and the list of running work** (blueprint 3.4 and 15; not built in step 54a). Neither is drawn in the design, and neither needs backend work. Recommended: add toasts in step 54c with the first page that needs one, and leave out the header list of running work for launch. Until then, leaving a page while something runs hides its progress, and the result appears when you come back and the page reloads it.
- [ ] **Favicon and `public/icons.svg`.** The favicon is still the old purple shape; I can replace it with the new star. Nothing uses `icons.svg`; I can delete it.
- [ ] **Secondary pages in the redesign** (dashboard nudges, weekly brief, planner, Identity page). The plan froze them ("only unbreak or delete"). Recommended: they take the new shared components but no new layouts; any you don't want can be deleted in step 52.
- [ ] **Re-run the job extraction check** on the 10 saved postings (`app/scripts/eval_jd_extraction.py`), to confirm that marking off the posting's text hasn't lowered its accuracy. It costs about 70,000 of the free tier's 200,000 daily tokens, so I haven't.

- [ ] **Update packages with known vulnerabilities** (found 2026-11-29; the pinned versions are the ones already in use). Recommended before launch: take the fixed versions, and replace `python-jose` with PyJWT, as it and `ecdsa`, which it brings in, have no fixed release.
  - Worth doing soonest: `certifi` (trusts a certificate authority whose keys were compromised, so it affects outgoing HTTPS).
  - Backend, with fixes, in parts the app doesn't appear to use or only feeds trusted data: `cryptography` (needs the major version 50), `urllib3`, `pyasn1`, `dnspython`.
  - `python-jose` and `ecdsa`: the reported attacks need a public key as the signing key, or ECDSA signing; the app uses neither.
  - Frontend: `vite`, `react-router`, `postcss`, `nanoid`, `source-map-js` (build tools, the development server, or a React Router mode the app doesn't use). Check again with `npm audit` in `frontend/`.

- [ ] **Daily AI limit per user.** Set to 100 calls. On Groq's free tier that is too generous to protect anyone: one person using all of it could spend the whole app's 200,000 daily tokens. Roughly 30 would stop one user taking everything but still allows only about a handful of active users a day. Change it with `LLM_DAILY_CALLS_PER_USER` in `.env`; decide it together with the provider below.
- [ ] **How much evidence should count?** A skill needs a score of 60% to be met and 30% to count partly. One source rarely gets there: a skill used in one job (25%) or seen in one ordinary GitHub repo (18% to 39%) is usually shown as a gap, and one project that describes it (35%) only counts partly. LeetCode is more generous by design: 100 problems across 5 topics meets "algorithms" by itself. Tell me if either should change; the numbers are in `services/evidence/scoring.py`.
- [ ] **How long to stay signed in.** A browser is signed out after 14 days without being used (`REFRESH_TOKEN_DAYS`); one used regularly stays signed in indefinitely. Say if you want a hard limit, such as 90 days.
- [ ] **Sign-in attempts per address.** Set to 10 a minute (`AUTH_RATE_LIMIT_REQUESTS`). Everyone behind one shared address, such as a campus network, shares them, so raise it if a group will sign up together. The other limits are 120 requests a minute per address and 20 pieces of AI work a minute per user.
- [ ] **Hosting** (Render or Fly.io with managed Postgres, or one VPS). Needed for step 13 (staging) and Stage J.
- [x] **Password reset and email verification.** Decided: built over SMTP; unconfirmed accounts can use everything except AI.
- [ ] **Mail service for launch** (Resend, Postmark or similar), once you have a domain. Gmail is fine for testing but caps daily sending and sends from your personal address. Switching is a change of settings only.
- [ ] **`services/projects/curation.py`.** Only tests use it, the app never calls it. Keep, wire in, or delete?
- [ ] **LLM provider and monthly budget.** Currently Groq (`openai/gpt-oss-120b`). The tailored-resume and interview-kit stages will make many more LLM calls per user: rewording one resume takes a call of about 750 tokens for each bullet that mentions a job skill, at most 32 calls (about 24,000 tokens). The free tier is too small to launch on: 200,000 tokens a day and 8,000 a minute for the whole app, where analysing one job takes about 6,000 to 7,000. That is roughly 30 jobs a day for all users together, and a very long posting may not fit in the per-minute limit at all. One interview answer takes three calls, roughly 6,000 tokens, so about one a minute and 30 a day.

## Things only you can do

- [ ] **Optional: add job descriptions you care about** (for example campus placement ones) as `.txt` files in `backend/eval/jd_extraction/jds/`, list the skills you expect in `gold.json` beside it, and ask me to run the check. It needs a local database; the command is at the top of `app/scripts/eval_jd_extraction.py`.
- [ ] **Run the journey once by hand with a real `GROQ_API_KEY`** (Stage A, steps 3 and 4, which you skipped): register, upload a resume, sync GitHub, add a job, skill gap, tailoring, interview. Write what breaks into `docs/known-issues.md`. Only job analysis and parts of interview practice have been checked against the real model.
- [ ] **Repair CI** (Stage A, step 5, skipped): the workflow still runs on Windows with no Postgres, so the database-backed tests are skipped there. I can do this edit if you tell me to.
- [ ] **Staging account and secrets** for the hosting choice above: `JWT_SECRET`, `ENCRYPTION_KEY`, `GROQ_API_KEY`, `GOOGLE_CLIENT_ID`. Never paste them into chat.
- [ ] **Google OAuth console:** add the staging and production origins to the allowed origins.
- [ ] **Set the `SMTP_*` and `MAIL_FROM` settings on the host.** The backend refuses to start over HTTPS without them. Add your domain's SPF and DKIM records as the mail service asks, or mail lands in spam.
- [ ] **Serve the app and the API under one domain** (such as `app.example.com` and `api.example.com`), or the sign-in cookie needs `COOKIE_SAMESITE=none`, which some browsers block. Free host addresses such as two different `onrender.com` names count as different sites.
- [ ] **When deploying, set `TRUSTED_PROXIES`** to the addresses of the host's proxy or load balancer (it depends on the hosting choice; I'll help find them). Without it every user looks like the same caller and shares one limit, including the 10 sign-in attempts a minute.

## Later (not yet needed)

- [ ] Privacy policy and terms. They must say that user data is sent to the LLM provider, and that a deleted account's data stays in database backups until they expire and in server logs until those are discarded (decide how long you keep each).
- [ ] Domain name and TLS, once hosting is chosen.
- [ ] 5 to 10 real people for the closed beta (Stage K).
- [ ] Error-tracking account (Sentry or similar) for Stage J.
