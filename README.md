# Polaris

One verified record of what you can demonstrate, turned into a tailored resume and an interview
kit for any job description, without inventing a claim. See
[the problem statement](docs/problem-statement.md).

## How it fits together

| Part | What it is |
|---|---|
| `backend/` | FastAPI, SQLAlchemy and Alembic on PostgreSQL 17. Python 3.13, managed with uv. |
| `frontend/` | React, built with Vite. |
| `infra/docker/` | Images for both, and the nginx settings. |
| `scripts/` | The smoke test. |

Slow work, mostly model calls, answers `202` and runs inside the server process. Run **one**
server process: running jobs and rate limits are kept in its memory.

## Setup

1. Copy `.env.example` to `.env` at the repository root and fill it in (see below).
2. Backend:

   ```powershell
   cd backend
   uv sync
   uv run alembic upgrade head
   uv run uvicorn app.main:app --reload
   ```

3. Frontend, in a second terminal:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

4. Open <http://localhost:5173>. Use `localhost`, not `127.0.0.1`, or the sign-in cookie isn't sent.

With Docker instead: `docker compose up`. Add `--profile local-db` to run PostgreSQL too, and set
`DATABASE_URL=postgresql://polaris:polaris@db:5432/polaris`.

## Environment

`.env.example` explains every variable. These matter most:

| Variable | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection |
| `JWT_SECRET` | yes, 32+ characters | Signs sign-in tokens |
| `ENCRYPTION_KEY` | yes | Encrypts stored GitHub tokens. Changing it unlinks them. |
| `GROQ_API_KEY` | for AI features | The language model |
| `FRONTEND_ORIGIN` | in production | The app's exact address |
| `ENVIRONMENT` | in production | `production` hides the API docs |
| `SMTP_HOST`, `MAIL_FROM` | over HTTPS | Confirmation and password emails |
| `TRUSTED_PROXIES` | behind a proxy | Without it all users share one rate limit |
| `VITE_API_BASE_URL`, `VITE_GOOGLE_CLIENT_ID` | frontend build | Written into the built files |

## Checks

```powershell
cd backend
uv run pytest
```

Tests that use a database run only when `TEST_DATABASE_URL` points at a throwaway one whose name
contains `test`. Its contents are dropped.

```powershell
cd frontend
npm run lint
npm run unused
npm test
npm run build
npm run e2e   # opens every page in a browser; needs TEST_DATABASE_URL, as above
```

The first browser run needs `npx playwright install chromium`.

## A filled account to look at

`tests.demo.server` runs the real app with a made-up person's data and a stand-in model, so it needs
no keys. It drops everything in the `TEST_DATABASE_URL` database.

```powershell
cd backend
uv run python -m tests.demo.server
```

```powershell
cd frontend
$env:VITE_API_BASE_URL = "http://localhost:8010"
npm run dev -- --port 5174
```

Sign in at <http://localhost:5174> as `asha.rao@example.com`, password `a-demo-password`.

Against a running server:

```powershell
cd backend
uv run python ../scripts/smoke_test.py http://localhost:8000
```

## Deployment

The default target of each Dockerfile is the production one.

```powershell
docker build -f infra/docker/Dockerfile.backend -t polaris-backend .
docker build -f infra/docker/Dockerfile.frontend -t polaris-frontend `
  --build-arg VITE_API_BASE_URL=https://api.example.com `
  --build-arg VITE_GOOGLE_CLIENT_ID=your-client-id .
```

- Serve the app and the API under one domain, over HTTPS.
- Pass secrets at run time. No `.env` goes into an image.
- Run `alembic upgrade head` from the new backend image before starting it, with a database backup
  taken first.
- Use `/health` to check the process and `/ready` to check that it can reach the database.
- To roll back, run the previous image. `alembic downgrade` restores the schema, not dropped data,
  so restore the backup if a migration removed any.

## License

MIT.
