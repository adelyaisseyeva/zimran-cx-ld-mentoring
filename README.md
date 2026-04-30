# Mentor Evaluation

Internal web app for mentors to evaluate newbie CX agents over a 3-day onboarding period.

## Local development

### Prerequisites
- Docker Desktop
- Python 3.12
- Node.js 20+

### One-time setup
```bash
docker compose up -d postgres
docker compose exec postgres createdb -U mentors mentors_test  # for tests
cd backend && python3.12 -m venv .venv && source .venv/bin/activate && pip install -e ".[dev]"
aerich upgrade
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=changeme python -m scripts.seed_admin
cd ../frontend && npm install
```

### Run
- Backend: `cd backend && source .venv/bin/activate && uvicorn app.main:app --reload`
- Frontend: `cd frontend && npm run dev`
- Open http://localhost:5173

### Tests
- Backend: `cd backend && pytest -v`
- Frontend: `cd frontend && npm test`

## Production deploy
Build: `docker build -t mentors-app .`
Run with `DATABASE_URL`, `JWT_SECRET`, and `ENVIRONMENT=prod` set.

## Docs
- [Design spec](docs/superpowers/specs/2026-04-29-mentor-evaluation-database-design.md)
- [Implementation plan](docs/superpowers/plans/2026-04-29-mentor-evaluation-database.md)
