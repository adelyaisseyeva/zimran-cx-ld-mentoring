# Mentor Evaluation

Internal web app for mentors to evaluate newbie CX agents over a 3-day onboarding period.
Runs under the `zimran-labs` protocol: a FastAPI backend that serves a React SPA from one
container, deployed to the `labs-apps` EKS namespace behind the shared Okta-OIDC ALB.

## Layout

```
app/                 FastAPI backend (layered)
  api/v1/            route handlers (auth, users, scorecards, shifts, …)
  api/deps.py        shared request dependencies (auth)
  core/              config, db (Tortoise), security (JWT/bcrypt)
  models/            Tortoise ORM models
  schemas/           Pydantic schemas
  services/          business logic
  jobs/              APScheduler jobs
migrations/          Aerich migrations
scripts/             seed scripts + smoke-test.sh
frontend/            React + Vite SPA (built into the container, served at /)
k8s/                 labs deployment manifests
```

> The AI feedback-summary feature is temporarily disabled. `app/services/summary_generator.py`
> is kept for reference but is not wired in; the summary endpoint returns 503. To re-enable,
> route it through the LiteLLM proxy (see `pyproject.toml` and `k8s/` comments).

## Local development

### Prerequisites
- Docker Desktop
- Python 3.12+ and [uv](https://docs.astral.sh/uv/)
- Node.js 20+

### One-time setup
```bash
docker compose up -d postgres
docker compose exec postgres createdb -U mentors mentors_test   # for tests
uv sync --extra dev
aerich upgrade
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=changeme uv run python -m scripts.seed_admin
cd frontend && npm install
```

### Run
- Backend: `uv run uvicorn app.main:app --reload`
- Frontend: `cd frontend && npm run dev`
- Open http://localhost:5173

### Tests
- Backend: `uv run pytest`
- Frontend: `cd frontend && npm test`

### Smoke test (build image + hit /health)
```bash
./scripts/smoke-test.sh
```

## Deploy
Feature branch → PR to `main` → on merge, CI builds the image, pushes to ECR
`labs-apps/mentor-evaluation`, runs the Aerich migrate Job, and applies `k8s/`.
Run `/zimlab-prep-pr` before opening a PR.
