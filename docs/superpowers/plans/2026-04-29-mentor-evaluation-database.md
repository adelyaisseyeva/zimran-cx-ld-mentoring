# Mentor Evaluation Database — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an internal web app where mentors evaluate newbie CX agents over a 3-day onboarding period, with admin management of mentees/properties/topics/users and per-mentee 3-day reports.

**Architecture:** Single FastAPI service serving a REST API and a built React SPA from one Docker image. Tortoise ORM on PostgreSQL. APScheduler in-process for background jobs. Email + password auth with JWT in HttpOnly cookies.

**Tech Stack:** Python 3.12, FastAPI, Tortoise ORM, PostgreSQL 16, APScheduler, passlib[bcrypt], python-jose, pytest. React 18 + Vite + TypeScript + Tailwind CSS, Vitest + React Testing Library, Playwright.

**Spec:** [`docs/superpowers/specs/2026-04-29-mentor-evaluation-database-design.md`](../specs/2026-04-29-mentor-evaluation-database-design.md)

---

## File Structure

```
mentors/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                # FastAPI app, mounts routers, serves static
│   │   ├── config.py              # Settings (env vars)
│   │   ├── db.py                  # Tortoise init + TORTOISE_ORM dict
│   │   ├── auth/
│   │   │   ├── __init__.py
│   │   │   ├── security.py        # bcrypt, JWT encode/decode
│   │   │   ├── deps.py            # current_user, require_admin, require_mentor
│   │   │   └── routes.py          # /auth/login, /auth/logout, /auth/me
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── property.py
│   │   │   ├── mentee.py
│   │   │   ├── shift.py
│   │   │   ├── scorecard.py       # Scorecard + ScorecardCriterion
│   │   │   ├── topic.py           # Topic + TopicResponse
│   │   │   └── notification.py
│   │   ├── schemas/               # Pydantic schemas, mirrors models
│   │   ├── routers/
│   │   │   ├── users.py
│   │   │   ├── properties.py
│   │   │   ├── mentees.py
│   │   │   ├── shifts.py
│   │   │   ├── topics.py
│   │   │   ├── scorecards.py
│   │   │   └── notifications.py
│   │   ├── services/
│   │   │   ├── scorecard_validation.py
│   │   │   └── notification_trigger.py
│   │   └── jobs/
│   │       └── scheduler.py       # APScheduler setup + job functions
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_*.py
│   ├── pyproject.toml
│   ├── pytest.ini
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── api.ts                 # fetch wrapper
│   │   ├── auth/AuthContext.tsx
│   │   ├── components/
│   │   │   ├── Layout.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── NotificationsBell.tsx
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── MenteesPage.tsx    # holds Cards/Detail tab switcher
│   │   │   ├── ScorecardFormPage.tsx
│   │   │   ├── MyShiftsPage.tsx
│   │   │   ├── PropertiesAdminPage.tsx
│   │   │   ├── TopicsAdminPage.tsx
│   │   │   ├── UsersAdminPage.tsx
│   │   │   └── MenteesAdminPage.tsx
│   │   └── views/
│   │       ├── MenteesCardsView.tsx
│   │       └── MenteesDetailView.tsx
│   ├── tests/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── tsconfig.json
├── docker-compose.yml             # Postgres for local dev
├── Dockerfile                     # Production: backend serves built frontend
├── README.md
└── docs/superpowers/{specs,plans}/
```

---

## Task 0: Initialize repo and project skeleton

**Files:**
- Create: `.gitignore`, `README.md`, `docker-compose.yml`

- [ ] **Step 1: Initialize git**

```bash
cd /Users/temporary/mentors && git init && git add docs && git commit -m "docs: add design spec"
```

- [ ] **Step 2: Create `.gitignore`**

```
# Python
__pycache__/
*.pyc
.venv/
.pytest_cache/
.ruff_cache/
.coverage

# Node
node_modules/
frontend/dist/

# Env
.env
.env.local

# IDE
.vscode/
.idea/

# OS
.DS_Store
```

- [ ] **Step 3: Create `docker-compose.yml` for dev Postgres**

```yaml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: mentors
      POSTGRES_USER: mentors
      POSTGRES_PASSWORD: mentors
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
```

- [ ] **Step 4: Start Postgres and verify**

Run: `docker compose up -d postgres && docker compose ps`
Expected: `postgres` row with status `Up`.

- [ ] **Step 5: Commit**

```bash
git add .gitignore docker-compose.yml && git commit -m "chore: scaffold repo with dev postgres"
```

---

## Task 1: Backend project scaffolding (FastAPI hello world)

**Files:**
- Create: `backend/pyproject.toml`, `backend/pytest.ini`, `backend/app/__init__.py`, `backend/app/main.py`, `backend/app/config.py`, `backend/tests/__init__.py`, `backend/tests/conftest.py`, `backend/tests/test_health.py`

- [ ] **Step 1: Create `backend/pyproject.toml`**

```toml
[project]
name = "mentors-backend"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
    "fastapi>=0.115",
    "uvicorn[standard]>=0.32",
    "tortoise-orm[asyncpg]>=0.21",
    "aerich>=0.7",
    "passlib[bcrypt]>=1.7",
    "python-jose[cryptography]>=3.3",
    "python-multipart>=0.0.20",
    "apscheduler>=3.10",
    "pydantic-settings>=2.6",
]

[project.optional-dependencies]
dev = [
    "pytest>=8",
    "pytest-asyncio>=0.24",
    "httpx>=0.27",
    "ruff>=0.7",
    "black>=24",
]

[tool.ruff]
line-length = 100
target-version = "py312"

[tool.black]
line-length = 100
target-version = ["py312"]
```

- [ ] **Step 2: Create `backend/pytest.ini`**

```ini
[pytest]
asyncio_mode = auto
testpaths = tests
```

- [ ] **Step 3: Set up venv and install**

Run:
```bash
cd backend && python3.12 -m venv .venv && source .venv/bin/activate && pip install -e ".[dev]"
```
Expected: install completes, no errors.

- [ ] **Step 4: Create `backend/app/__init__.py`** (empty file)

- [ ] **Step 5: Create `backend/app/config.py`**

```python
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgres://mentors:mentors@localhost:5432/mentors"
    jwt_secret: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_hours: int = 24
    cookie_secure: bool = False  # True in prod (HTTPS only)
    environment: str = "dev"


@lru_cache
def get_settings() -> Settings:
    return Settings()
```

- [ ] **Step 6: Create `backend/app/main.py`**

```python
from fastapi import FastAPI


def create_app() -> FastAPI:
    app = FastAPI(title="Mentor Evaluation API")

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
```

- [ ] **Step 7: Create `backend/tests/__init__.py`** (empty)

- [ ] **Step 8: Create `backend/tests/conftest.py`**

```python
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import create_app


@pytest.fixture
async def client():
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
```

- [ ] **Step 9: Write failing health test `backend/tests/test_health.py`**

```python
async def test_health_returns_ok(client):
    response = await client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

- [ ] **Step 10: Run test**

Run: `cd backend && pytest tests/test_health.py -v`
Expected: PASS.

- [ ] **Step 11: Commit**

```bash
git add backend && git commit -m "feat(backend): scaffold FastAPI app with health endpoint"
```

---

## Task 2: Tortoise ORM setup with test database

**Files:**
- Create: `backend/app/db.py`
- Modify: `backend/app/main.py`, `backend/tests/conftest.py`

- [ ] **Step 1: Create test database**

Run: `docker compose exec postgres createdb -U mentors mentors_test`
Expected: succeeds (or "already exists" — both fine).

- [ ] **Step 2: Create `backend/app/db.py`**

```python
from tortoise import Tortoise
from tortoise.contrib.fastapi import register_tortoise

from app.config import get_settings

MODEL_MODULES = [
    "app.models.user",
    "app.models.property",
    "app.models.mentee",
    "app.models.shift",
    "app.models.scorecard",
    "app.models.topic",
    "app.models.notification",
]


TORTOISE_ORM = {
    "connections": {"default": get_settings().database_url},
    "apps": {
        "models": {
            "models": MODEL_MODULES + ["aerich.models"],
            "default_connection": "default",
        }
    },
}


def init_db(app):
    register_tortoise(
        app,
        db_url=get_settings().database_url,
        modules={"models": MODEL_MODULES},
        generate_schemas=False,
        add_exception_handlers=True,
    )


async def init_test_db(db_url: str):
    await Tortoise.init(db_url=db_url, modules={"models": MODEL_MODULES})
    await Tortoise.generate_schemas(safe=True)


async def close_test_db():
    await Tortoise.close_connections()
```

- [ ] **Step 3: Update `backend/app/main.py` to wire DB**

```python
from fastapi import FastAPI

from app.db import init_db


def create_app() -> FastAPI:
    app = FastAPI(title="Mentor Evaluation API")
    init_db(app)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
```

- [ ] **Step 4: Update `backend/tests/conftest.py` for DB fixtures**

```python
import os

import pytest
from httpx import ASGITransport, AsyncClient
from tortoise import Tortoise

from app.db import MODEL_MODULES, close_test_db, init_test_db
from app.main import create_app

TEST_DB_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgres://mentors:mentors@localhost:5432/mentors_test",
)


@pytest.fixture(autouse=True)
async def db():
    await init_test_db(TEST_DB_URL)
    yield
    # Drop everything between tests for isolation
    for conn in Tortoise._connections.all():
        pass
    await Tortoise._drop_databases()
    await close_test_db()


@pytest.fixture
async def client(db):
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
```

- [ ] **Step 5: Run health test to confirm DB wiring doesn't break it**

Run: `cd backend && pytest tests/test_health.py -v`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend && git commit -m "feat(backend): wire Tortoise ORM with test fixtures"
```

---

## Task 3: User model

**Files:**
- Create: `backend/app/models/__init__.py`, `backend/app/models/user.py`, `backend/tests/test_user_model.py`

- [ ] **Step 1: Create `backend/app/models/__init__.py`** (empty)

- [ ] **Step 2: Write failing test `backend/tests/test_user_model.py`**

```python
import pytest
from tortoise.exceptions import IntegrityError

from app.models.user import User, UserRole


async def test_create_user():
    user = await User.create(
        email="alice@example.com",
        password_hash="hash",
        full_name="Alice",
        role=UserRole.MENTOR,
    )
    assert user.id is not None
    assert user.is_active is True


async def test_email_must_be_unique():
    await User.create(
        email="bob@example.com", password_hash="x", full_name="Bob", role=UserRole.ADMIN
    )
    with pytest.raises(IntegrityError):
        await User.create(
            email="bob@example.com", password_hash="y", full_name="Bob 2", role=UserRole.ADMIN
        )
```

- [ ] **Step 3: Run test (expected to fail with import error)**

Run: `cd backend && pytest tests/test_user_model.py -v`
Expected: FAIL — ModuleNotFoundError.

- [ ] **Step 4: Create `backend/app/models/user.py`**

```python
from enum import Enum

from tortoise import fields
from tortoise.models import Model


class UserRole(str, Enum):
    MENTOR = "mentor"
    ADMIN = "admin"


class User(Model):
    id = fields.BigIntField(pk=True)
    email = fields.CharField(max_length=255, unique=True)
    password_hash = fields.CharField(max_length=255)
    full_name = fields.CharField(max_length=255)
    role = fields.CharEnumField(UserRole, max_length=16)
    avatar_url = fields.CharField(max_length=512, null=True)
    is_active = fields.BooleanField(default=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "users"
```

- [ ] **Step 5: Run tests**

Run: `cd backend && pytest tests/test_user_model.py -v`
Expected: PASS (both tests).

- [ ] **Step 6: Commit**

```bash
git add backend && git commit -m "feat(backend): add User model with email uniqueness"
```

---

## Task 4: Property and Mentee models

**Files:**
- Create: `backend/app/models/property.py`, `backend/app/models/mentee.py`, `backend/tests/test_property_model.py`, `backend/tests/test_mentee_model.py`

- [ ] **Step 1: Write failing test `backend/tests/test_property_model.py`**

```python
import pytest
from tortoise.exceptions import IntegrityError

from app.models.property import Property


async def test_create_property():
    prop = await Property.create(name="Property X")
    assert prop.id is not None
    assert prop.is_active is True


async def test_property_name_unique():
    await Property.create(name="Dup")
    with pytest.raises(IntegrityError):
        await Property.create(name="Dup")
```

- [ ] **Step 2: Create `backend/app/models/property.py`**

```python
from tortoise import fields
from tortoise.models import Model


class Property(Model):
    id = fields.BigIntField(pk=True)
    name = fields.CharField(max_length=255, unique=True)
    is_active = fields.BooleanField(default=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "properties"
```

- [ ] **Step 3: Run property tests**

Run: `cd backend && pytest tests/test_property_model.py -v`
Expected: PASS.

- [ ] **Step 4: Write failing test `backend/tests/test_mentee_model.py`**

```python
from datetime import date

from app.models.mentee import Mentee
from app.models.property import Property


async def test_create_mentee_with_property():
    prop = await Property.create(name="Property A")
    mentee = await Mentee.create(
        full_name="New CX Agent",
        email="newbie@example.com",
        mentoring_start_date=date(2026, 5, 1),
        property=prop,
    )
    assert mentee.id is not None
    assert mentee.deleted_at is None
    assert (await mentee.property).name == "Property A"
```

- [ ] **Step 5: Create `backend/app/models/mentee.py`**

```python
from tortoise import fields
from tortoise.models import Model


class Mentee(Model):
    id = fields.BigIntField(pk=True)
    full_name = fields.CharField(max_length=255)
    email = fields.CharField(max_length=255)
    avatar_url = fields.CharField(max_length=512, null=True)
    mentoring_start_date = fields.DateField()
    property = fields.ForeignKeyField("models.Property", related_name="mentees")
    deleted_at = fields.DatetimeField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "mentees"
```

- [ ] **Step 6: Run mentee tests**

Run: `cd backend && pytest tests/test_mentee_model.py -v`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend && git commit -m "feat(backend): add Property and Mentee models"
```

---

## Task 5: Shift model with uniqueness constraint

**Files:**
- Create: `backend/app/models/shift.py`, `backend/tests/test_shift_model.py`

- [ ] **Step 1: Write failing test `backend/tests/test_shift_model.py`**

```python
from datetime import date

import pytest
from tortoise.exceptions import IntegrityError

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.shift import Shift
from app.models.user import User, UserRole


async def _make_mentee_and_mentor():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="M", email="m@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="mentor@x.com", password_hash="x", full_name="Mentor", role=UserRole.MENTOR
    )
    return mentee, mentor


async def test_create_shift():
    mentee, mentor = await _make_mentee_and_mentor()
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    assert shift.id is not None
    assert shift.day_number == 1


async def test_one_shift_per_mentee_day():
    mentee, mentor = await _make_mentee_and_mentor()
    await Shift.create(mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor)
    with pytest.raises(IntegrityError):
        await Shift.create(mentee=mentee, day_number=1, shift_date=date(2026, 5, 2), mentor=mentor)
```

- [ ] **Step 2: Create `backend/app/models/shift.py`**

```python
from tortoise import fields
from tortoise.models import Model


class Shift(Model):
    id = fields.BigIntField(pk=True)
    mentee = fields.ForeignKeyField("models.Mentee", related_name="shifts")
    day_number = fields.SmallIntField()  # 1, 2, or 3
    shift_date = fields.DateField()
    mentor = fields.ForeignKeyField("models.User", related_name="shifts_as_mentor")
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "shifts"
        unique_together = (("mentee", "day_number"),)
```

- [ ] **Step 3: Run tests**

Run: `cd backend && pytest tests/test_shift_model.py -v`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add backend && git commit -m "feat(backend): add Shift model with mentee/day uniqueness"
```

---

## Task 6: Scorecard and ScorecardCriterion models

**Files:**
- Create: `backend/app/models/scorecard.py`, `backend/tests/test_scorecard_model.py`

- [ ] **Step 1: Write failing test `backend/tests/test_scorecard_model.py`**

```python
from datetime import date

import pytest
from tortoise.exceptions import IntegrityError

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.scorecard import (
    CRITERION_KEYS,
    CriterionKey,
    Scorecard,
    ScorecardCriterion,
    ScorecardStatus,
)
from app.models.shift import Shift
from app.models.user import User, UserRole


async def _shift():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="M", email="m@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="m1@x.com", password_hash="x", full_name="M1", role=UserRole.MENTOR
    )
    return await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )


async def test_create_scorecard_defaults_to_draft():
    shift = await _shift()
    user = await User.first()
    sc = await Scorecard.create(shift=shift, created_by=user)
    assert sc.status == ScorecardStatus.DRAFT
    assert sc.submitted_at is None


async def test_one_scorecard_per_shift():
    shift = await _shift()
    user = await User.first()
    await Scorecard.create(shift=shift, created_by=user)
    with pytest.raises(IntegrityError):
        await Scorecard.create(shift=shift, created_by=user)


async def test_criterion_keys_complete():
    assert len(CRITERION_KEYS) == 6
    assert set(CRITERION_KEYS) == {k.value for k in CriterionKey}


async def test_unique_criterion_per_scorecard():
    shift = await _shift()
    user = await User.first()
    sc = await Scorecard.create(shift=shift, created_by=user)
    await ScorecardCriterion.create(scorecard=sc, criterion_key=CriterionKey.TECH_PROFICIENCY)
    with pytest.raises(IntegrityError):
        await ScorecardCriterion.create(scorecard=sc, criterion_key=CriterionKey.TECH_PROFICIENCY)
```

- [ ] **Step 2: Create `backend/app/models/scorecard.py`**

```python
from enum import Enum

from tortoise import fields
from tortoise.models import Model


class ScorecardStatus(str, Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    LOCKED = "locked"


class CriterionKey(str, Enum):
    TECH_PROFICIENCY = "tech_proficiency"
    TONE_CASCADES = "tone_cascades"
    ATTENTION = "attention"
    LEARNING_CURVE = "learning_curve"
    PRODUCTIVITY_PACE = "productivity_pace"
    DISCIPLINE_ENGAGEMENT = "discipline_engagement"


CRITERION_KEYS: list[str] = [k.value for k in CriterionKey]


class Scorecard(Model):
    id = fields.BigIntField(pk=True)
    shift = fields.OneToOneField("models.Shift", related_name="scorecard")
    status = fields.CharEnumField(ScorecardStatus, max_length=16, default=ScorecardStatus.DRAFT)
    submitted_at = fields.DatetimeField(null=True)
    locked_at = fields.DatetimeField(null=True)
    strengths = fields.TextField(null=True)
    areas_for_improvement = fields.TextField(null=True)
    created_by = fields.ForeignKeyField("models.User", related_name="scorecards_created")
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "scorecards"


class ScorecardCriterion(Model):
    id = fields.BigIntField(pk=True)
    scorecard = fields.ForeignKeyField("models.Scorecard", related_name="criteria")
    criterion_key = fields.CharEnumField(CriterionKey, max_length=32)
    score = fields.SmallIntField(null=True)  # 1..5
    comment = fields.TextField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "scorecard_criteria"
        unique_together = (("scorecard", "criterion_key"),)
```

- [ ] **Step 3: Run tests**

Run: `cd backend && pytest tests/test_scorecard_model.py -v`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add backend && git commit -m "feat(backend): add Scorecard + ScorecardCriterion models"
```

---

## Task 7: Topic and TopicResponse models

**Files:**
- Create: `backend/app/models/topic.py`, `backend/tests/test_topic_model.py`

- [ ] **Step 1: Write failing test `backend/tests/test_topic_model.py`**

```python
from datetime import date, datetime, timezone

import pytest
from tortoise.exceptions import IntegrityError

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.shift import Shift
from app.models.topic import Topic, TopicResponse, TopicResponseStatus
from app.models.user import User, UserRole


async def test_create_topic():
    t = await Topic.create(day_number=1, label="Refund flow", display_order=1)
    assert t.is_active is True


async def test_topic_response_status():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="M", email="m@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="m@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    topic = await Topic.create(day_number=1, label="X", display_order=1)
    resp = await TopicResponse.create(
        shift=shift,
        topic=topic,
        status=TopicResponseStatus.NOT_COVERED,
        reason="ran out of time",
        responded_by=mentor,
        responded_at=datetime.now(timezone.utc),
    )
    assert resp.status == TopicResponseStatus.NOT_COVERED


async def test_one_response_per_shift_topic():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="M", email="m@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="m@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    topic = await Topic.create(day_number=1, label="X", display_order=1)
    await TopicResponse.create(
        shift=shift,
        topic=topic,
        status=TopicResponseStatus.COVERED,
        responded_by=mentor,
        responded_at=datetime.now(timezone.utc),
    )
    with pytest.raises(IntegrityError):
        await TopicResponse.create(
            shift=shift,
            topic=topic,
            status=TopicResponseStatus.COVERED,
            responded_by=mentor,
            responded_at=datetime.now(timezone.utc),
        )
```

- [ ] **Step 2: Create `backend/app/models/topic.py`**

```python
from enum import Enum

from tortoise import fields
from tortoise.models import Model


class TopicResponseStatus(str, Enum):
    COVERED = "covered"
    NOT_COVERED = "not_covered"


class Topic(Model):
    id = fields.BigIntField(pk=True)
    day_number = fields.SmallIntField()  # 1..3
    label = fields.CharField(max_length=512)
    display_order = fields.IntField()
    is_active = fields.BooleanField(default=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "topics"


class TopicResponse(Model):
    id = fields.BigIntField(pk=True)
    shift = fields.ForeignKeyField("models.Shift", related_name="topic_responses")
    topic = fields.ForeignKeyField("models.Topic", related_name="responses")
    status = fields.CharEnumField(TopicResponseStatus, max_length=16)
    reason = fields.TextField(null=True)
    responded_by = fields.ForeignKeyField("models.User", related_name="topic_responses_made")
    responded_at = fields.DatetimeField()

    class Meta:
        table = "topic_responses"
        unique_together = (("shift", "topic"),)
```

- [ ] **Step 3: Run tests**

Run: `cd backend && pytest tests/test_topic_model.py -v`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add backend && git commit -m "feat(backend): add Topic and TopicResponse models"
```

---

## Task 8: Notification model

**Files:**
- Create: `backend/app/models/notification.py`, `backend/tests/test_notification_model.py`

- [ ] **Step 1: Write failing test `backend/tests/test_notification_model.py`**

```python
from app.models.notification import Notification, NotificationType
from app.models.user import User, UserRole


async def test_create_notification():
    admin = await User.create(
        email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN
    )
    n = await Notification.create(
        user=admin,
        type=NotificationType.DAY_ALL_SUBMITTED,
        payload_json={"shift_date": "2026-05-01", "shift_count": 3},
    )
    assert n.read_at is None
    assert n.payload_json["shift_count"] == 3
```

- [ ] **Step 2: Create `backend/app/models/notification.py`**

```python
from enum import Enum

from tortoise import fields
from tortoise.models import Model


class NotificationType(str, Enum):
    DAY_ALL_SUBMITTED = "day_all_submitted"


class Notification(Model):
    id = fields.BigIntField(pk=True)
    user = fields.ForeignKeyField("models.User", related_name="notifications")
    type = fields.CharEnumField(NotificationType, max_length=32)
    payload_json = fields.JSONField()
    read_at = fields.DatetimeField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        table = "notifications"
```

- [ ] **Step 3: Run tests**

Run: `cd backend && pytest tests/test_notification_model.py -v`
Expected: PASS.

- [ ] **Step 4: Run full backend test suite**

Run: `cd backend && pytest -v`
Expected: all model tests PASS.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add Notification model"
```

---

## Task 9: Aerich migrations setup

**Files:**
- Create: `backend/aerich.ini` (auto-generated)
- Modify: directory `backend/migrations/`

- [ ] **Step 1: Initialize aerich**

Run: `cd backend && aerich init -t app.db.TORTOISE_ORM`
Expected: creates `pyproject.toml` aerich section + `migrations/` dir.

- [ ] **Step 2: Create initial migration**

Run: `cd backend && aerich init-db`
Expected: creates initial migration in `migrations/models/`.

- [ ] **Step 3: Verify migration applies cleanly to dev DB**

Run: `cd backend && aerich upgrade`
Expected: success or "no migrations to apply" if already applied.

- [ ] **Step 4: Commit**

```bash
git add backend && git commit -m "chore(backend): initialize aerich migrations"
```

---

## Task 10: Auth — password hashing and JWT

**Files:**
- Create: `backend/app/auth/__init__.py`, `backend/app/auth/security.py`, `backend/tests/test_auth_security.py`

- [ ] **Step 1: Create `backend/app/auth/__init__.py`** (empty)

- [ ] **Step 2: Write failing test `backend/tests/test_auth_security.py`**

```python
from datetime import timedelta

import pytest

from app.auth.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_and_verify_password():
    h = hash_password("secret123")
    assert verify_password("secret123", h)
    assert not verify_password("wrong", h)


def test_jwt_round_trip():
    token = create_access_token({"sub": "42", "role": "admin"})
    payload = decode_access_token(token)
    assert payload["sub"] == "42"
    assert payload["role"] == "admin"


def test_jwt_expired():
    token = create_access_token({"sub": "1"}, expires_delta=timedelta(seconds=-1))
    with pytest.raises(ValueError, match="expired"):
        decode_access_token(token)


def test_jwt_tampered():
    token = create_access_token({"sub": "1"}) + "x"
    with pytest.raises(ValueError):
        decode_access_token(token)
```

- [ ] **Step 3: Create `backend/app/auth/security.py`**

```python
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import get_settings

_pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return _pwd.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return _pwd.verify(password, password_hash)


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    settings = get_settings()
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(hours=settings.jwt_expire_hours)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    settings = get_settings()
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
    except JWTError as e:
        if "expired" in str(e).lower():
            raise ValueError("token expired") from e
        raise ValueError("invalid token") from e
```

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_auth_security.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add password hashing and JWT utilities"
```

---

## Task 11: Auth — login, logout, /me endpoints + role dependencies

**Files:**
- Create: `backend/app/auth/deps.py`, `backend/app/auth/routes.py`, `backend/tests/test_auth_routes.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Write failing test `backend/tests/test_auth_routes.py`**

```python
from app.auth.security import hash_password
from app.models.user import User, UserRole


async def _make_user(email="alice@x.com", password="hunter2", role=UserRole.MENTOR):
    return await User.create(
        email=email,
        password_hash=hash_password(password),
        full_name="A",
        role=role,
    )


async def test_login_success(client):
    await _make_user()
    resp = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "hunter2"}
    )
    assert resp.status_code == 200
    assert resp.cookies.get("session") is not None
    assert resp.json()["user"]["email"] == "alice@x.com"


async def test_login_wrong_password(client):
    await _make_user()
    resp = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "wrong"}
    )
    assert resp.status_code == 401


async def test_login_inactive_blocked(client):
    user = await _make_user()
    user.is_active = False
    await user.save()
    resp = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "hunter2"}
    )
    assert resp.status_code == 401


async def test_me_requires_auth(client):
    resp = await client.get("/api/auth/me")
    assert resp.status_code == 401


async def test_me_returns_user(client):
    await _make_user()
    login = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "hunter2"}
    )
    cookie = login.cookies["session"]
    resp = await client.get("/api/auth/me", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json()["email"] == "alice@x.com"


async def test_logout_clears_cookie(client):
    await _make_user()
    login = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "hunter2"}
    )
    cookie = login.cookies["session"]
    resp = await client.post("/api/auth/logout", cookies={"session": cookie})
    assert resp.status_code == 204
```

- [ ] **Step 2: Create `backend/app/auth/deps.py`**

```python
from fastapi import Cookie, HTTPException, status

from app.auth.security import decode_access_token
from app.models.user import User, UserRole


async def current_user(session: str | None = Cookie(default=None)) -> User:
    if not session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
    try:
        payload = decode_access_token(session)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
    user = await User.get_or_none(id=int(payload["sub"]))
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)
    return user


async def require_admin(user: User = ...) -> User:
    # Pattern note: callers compose this with current_user via Depends()
    raise NotImplementedError  # replaced below


def admin_only_factory():
    from fastapi import Depends

    async def _check(user: User = Depends(current_user)) -> User:
        if user.role != UserRole.ADMIN:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)
        return user

    return _check


def mentor_or_admin_factory():
    from fastapi import Depends

    async def _check(user: User = Depends(current_user)) -> User:
        if user.role not in (UserRole.MENTOR, UserRole.ADMIN):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)
        return user

    return _check


require_admin_dep = admin_only_factory()
require_mentor_or_admin_dep = mentor_or_admin_factory()
```

- [ ] **Step 3: Create `backend/app/auth/routes.py`**

```python
from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, EmailStr

from app.auth.deps import current_user
from app.auth.security import create_access_token, verify_password
from app.config import get_settings
from app.models.user import User

router = APIRouter(prefix="/api/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    avatar_url: str | None = None


@router.post("/login")
async def login(body: LoginRequest, response: Response):
    user = await User.get_or_none(email=body.email)
    if user is None or not user.is_active or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid credentials")
    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    settings = get_settings()
    response.set_cookie(
        "session",
        token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        max_age=settings.jwt_expire_hours * 3600,
    )
    return {
        "user": UserOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role=user.role.value,
            avatar_url=user.avatar_url,
        ).model_dump()
    }


@router.post("/logout", status_code=204)
async def logout(response: Response):
    response.delete_cookie("session")
    return Response(status_code=204)


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(current_user)):
    return UserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role.value,
        avatar_url=user.avatar_url,
    )
```

- [ ] **Step 4: Wire router in `backend/app/main.py`**

```python
from fastapi import FastAPI

from app.auth.routes import router as auth_router
from app.db import init_db


def create_app() -> FastAPI:
    app = FastAPI(title="Mentor Evaluation API")
    init_db(app)
    app.include_router(auth_router)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
```

- [ ] **Step 5: Run tests**

Run: `cd backend && pytest tests/test_auth_routes.py -v`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend && git commit -m "feat(backend): add login, logout, /me with role dependencies"
```

---

## Task 12: Schemas package + shared response patterns

**Files:**
- Create: `backend/app/schemas/__init__.py`, `backend/app/schemas/common.py`, `backend/app/schemas/user.py`, `backend/app/schemas/property.py`, `backend/app/schemas/mentee.py`, `backend/app/schemas/shift.py`, `backend/app/schemas/topic.py`, `backend/app/schemas/scorecard.py`, `backend/app/schemas/notification.py`

- [ ] **Step 1: Create `backend/app/schemas/__init__.py`** (empty)

- [ ] **Step 2: Create `backend/app/schemas/common.py`**

```python
from datetime import datetime
from typing import Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class ListResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int


class TimestampMixin(BaseModel):
    created_at: datetime
    updated_at: datetime
```

- [ ] **Step 3: Create `backend/app/schemas/user.py`**

```python
from pydantic import BaseModel, EmailStr

from app.models.user import UserRole


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    role: UserRole
    avatar_url: str | None = None


class UserUpdate(BaseModel):
    full_name: str | None = None
    avatar_url: str | None = None
    is_active: bool | None = None
    password: str | None = None


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    avatar_url: str | None = None
    is_active: bool
```

- [ ] **Step 4: Create `backend/app/schemas/property.py`**

```python
from pydantic import BaseModel


class PropertyCreate(BaseModel):
    name: str


class PropertyUpdate(BaseModel):
    name: str | None = None
    is_active: bool | None = None


class PropertyOut(BaseModel):
    id: int
    name: str
    is_active: bool
```

- [ ] **Step 5: Create `backend/app/schemas/mentee.py`**

```python
from datetime import date

from pydantic import BaseModel, EmailStr

from app.schemas.property import PropertyOut


class MenteeCreate(BaseModel):
    full_name: str
    email: EmailStr
    avatar_url: str | None = None
    mentoring_start_date: date
    property_id: int


class MenteeUpdate(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    avatar_url: str | None = None
    mentoring_start_date: date | None = None
    property_id: int | None = None


class MenteeOut(BaseModel):
    id: int
    full_name: str
    email: str
    avatar_url: str | None = None
    mentoring_start_date: date
    property: PropertyOut
```

- [ ] **Step 6: Create `backend/app/schemas/shift.py`**

```python
from datetime import date

from pydantic import BaseModel


class ShiftCreate(BaseModel):
    mentee_id: int
    day_number: int  # 1..3
    shift_date: date
    mentor_id: int


class ShiftUpdate(BaseModel):
    shift_date: date | None = None
    mentor_id: int | None = None


class ShiftOut(BaseModel):
    id: int
    mentee_id: int
    day_number: int
    shift_date: date
    mentor_id: int
```

- [ ] **Step 7: Create `backend/app/schemas/topic.py`**

```python
from datetime import datetime

from pydantic import BaseModel

from app.models.topic import TopicResponseStatus


class TopicCreate(BaseModel):
    day_number: int
    label: str
    display_order: int


class TopicUpdate(BaseModel):
    label: str | None = None
    display_order: int | None = None
    is_active: bool | None = None


class TopicOut(BaseModel):
    id: int
    day_number: int
    label: str
    display_order: int
    is_active: bool


class TopicResponseUpsert(BaseModel):
    topic_id: int
    status: TopicResponseStatus
    reason: str | None = None


class TopicResponseOut(BaseModel):
    id: int
    topic_id: int
    status: TopicResponseStatus
    reason: str | None = None
    responded_at: datetime
```

- [ ] **Step 8: Create `backend/app/schemas/scorecard.py`**

```python
from datetime import datetime

from pydantic import BaseModel

from app.models.scorecard import CriterionKey, ScorecardStatus


class CriterionUpdate(BaseModel):
    criterion_key: CriterionKey
    score: int | None = None
    comment: str | None = None


class CriterionOut(BaseModel):
    criterion_key: CriterionKey
    score: int | None = None
    comment: str | None = None


class ScorecardDraftUpdate(BaseModel):
    strengths: str | None = None
    areas_for_improvement: str | None = None
    criteria: list[CriterionUpdate] | None = None


class ScorecardOut(BaseModel):
    id: int
    shift_id: int
    status: ScorecardStatus
    submitted_at: datetime | None = None
    locked_at: datetime | None = None
    strengths: str | None = None
    areas_for_improvement: str | None = None
    criteria: list[CriterionOut]
    updated_at: datetime
```

- [ ] **Step 9: Create `backend/app/schemas/notification.py`**

```python
from datetime import datetime

from pydantic import BaseModel


class NotificationOut(BaseModel):
    id: int
    type: str
    payload_json: dict
    read_at: datetime | None
    created_at: datetime
```

- [ ] **Step 10: Commit**

```bash
git add backend && git commit -m "feat(backend): add Pydantic schemas for all entities"
```

---

## Task 13: Users router (admin-only CRUD)

**Files:**
- Create: `backend/app/routers/__init__.py`, `backend/app/routers/users.py`, `backend/tests/test_users_router.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Create `backend/app/routers/__init__.py`** (empty)

- [ ] **Step 2: Write failing test `backend/tests/test_users_router.py`**

```python
from app.auth.security import hash_password
from app.models.user import User, UserRole


async def _login_as(client, email: str, password: str = "x"):
    resp = await client.post("/api/auth/login", json={"email": email, "password": password})
    return resp.cookies["session"]


async def _make_admin(email="admin@x.com", password="x"):
    return await User.create(
        email=email, password_hash=hash_password(password), full_name="A", role=UserRole.ADMIN
    )


async def _make_mentor(email="m@x.com", password="x"):
    return await User.create(
        email=email, password_hash=hash_password(password), full_name="M", role=UserRole.MENTOR
    )


async def test_list_users_requires_admin(client):
    await _make_mentor()
    cookie = await _login_as(client, "m@x.com")
    resp = await client.get("/api/users", cookies={"session": cookie})
    assert resp.status_code == 403


async def test_list_users_as_admin(client):
    await _make_admin()
    await _make_mentor()
    cookie = await _login_as(client, "admin@x.com")
    resp = await client.get("/api/users", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json()["total"] == 2


async def test_create_user(client):
    await _make_admin()
    cookie = await _login_as(client, "admin@x.com")
    resp = await client.post(
        "/api/users",
        json={
            "email": "new@x.com",
            "password": "secret",
            "full_name": "New",
            "role": "mentor",
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 201
    assert resp.json()["email"] == "new@x.com"


async def test_update_user(client):
    admin = await _make_admin()
    target = await _make_mentor()
    cookie = await _login_as(client, "admin@x.com")
    resp = await client.patch(
        f"/api/users/{target.id}",
        json={"full_name": "Renamed", "is_active": False},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["full_name"] == "Renamed"
    assert resp.json()["is_active"] is False
```

- [ ] **Step 3: Create `backend/app/routers/users.py`**

```python
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.deps import require_admin_dep
from app.auth.security import hash_password
from app.models.user import User
from app.schemas.common import ListResponse
from app.schemas.user import UserCreate, UserOut, UserUpdate

router = APIRouter(prefix="/api/users", tags=["users"], dependencies=[Depends(require_admin_dep)])


def _to_out(u: User) -> UserOut:
    return UserOut(
        id=u.id,
        email=u.email,
        full_name=u.full_name,
        role=u.role.value,
        avatar_url=u.avatar_url,
        is_active=u.is_active,
    )


@router.get("", response_model=ListResponse[UserOut])
async def list_users():
    users = await User.all().order_by("id")
    return ListResponse[UserOut](items=[_to_out(u) for u in users], total=len(users))


@router.post("", response_model=UserOut, status_code=201)
async def create_user(body: UserCreate):
    if await User.exists(email=body.email):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="email already in use")
    user = await User.create(
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        role=body.role,
        avatar_url=body.avatar_url,
    )
    return _to_out(user)


@router.patch("/{user_id}", response_model=UserOut)
async def update_user(user_id: int, body: UserUpdate):
    user = await User.get_or_none(id=user_id)
    if user is None:
        raise HTTPException(status_code=404)
    if body.full_name is not None:
        user.full_name = body.full_name
    if body.avatar_url is not None:
        user.avatar_url = body.avatar_url
    if body.is_active is not None:
        user.is_active = body.is_active
    if body.password is not None:
        user.password_hash = hash_password(body.password)
    await user.save()
    return _to_out(user)
```

- [ ] **Step 4: Wire router in `backend/app/main.py`**

```python
from fastapi import FastAPI

from app.auth.routes import router as auth_router
from app.db import init_db
from app.routers.users import router as users_router


def create_app() -> FastAPI:
    app = FastAPI(title="Mentor Evaluation API")
    init_db(app)
    app.include_router(auth_router)
    app.include_router(users_router)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
```

- [ ] **Step 5: Run tests**

Run: `cd backend && pytest tests/test_users_router.py -v`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend && git commit -m "feat(backend): add admin-only users router"
```

---

## Task 14: Properties router (admin-only CRUD)

**Files:**
- Create: `backend/app/routers/properties.py`, `backend/tests/test_properties_router.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Write failing test `backend/tests/test_properties_router.py`**

```python
from app.auth.security import hash_password
from app.models.property import Property
from app.models.user import User, UserRole


async def _admin_cookie(client):
    await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    resp = await client.post("/api/auth/login", json={"email": "a@x.com", "password": "x"})
    return resp.cookies["session"]


async def test_list_properties_empty(client):
    cookie = await _admin_cookie(client)
    resp = await client.get("/api/properties", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json() == {"items": [], "total": 0}


async def test_create_property(client):
    cookie = await _admin_cookie(client)
    resp = await client.post(
        "/api/properties", json={"name": "Property A"}, cookies={"session": cookie}
    )
    assert resp.status_code == 201
    assert resp.json()["name"] == "Property A"


async def test_create_property_duplicate_name(client):
    cookie = await _admin_cookie(client)
    await Property.create(name="Dup")
    resp = await client.post(
        "/api/properties", json={"name": "Dup"}, cookies={"session": cookie}
    )
    assert resp.status_code == 409


async def test_update_property(client):
    cookie = await _admin_cookie(client)
    p = await Property.create(name="Old")
    resp = await client.patch(
        f"/api/properties/{p.id}",
        json={"name": "New", "is_active": False},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["name"] == "New"
    assert resp.json()["is_active"] is False
```

- [ ] **Step 2: Create `backend/app/routers/properties.py`**

```python
from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.deps import require_admin_dep
from app.models.property import Property
from app.schemas.common import ListResponse
from app.schemas.property import PropertyCreate, PropertyOut, PropertyUpdate

router = APIRouter(
    prefix="/api/properties",
    tags=["properties"],
    dependencies=[Depends(require_admin_dep)],
)


def _to_out(p: Property) -> PropertyOut:
    return PropertyOut(id=p.id, name=p.name, is_active=p.is_active)


@router.get("", response_model=ListResponse[PropertyOut])
async def list_properties():
    items = await Property.all().order_by("name")
    return ListResponse[PropertyOut](items=[_to_out(p) for p in items], total=len(items))


@router.post("", response_model=PropertyOut, status_code=201)
async def create_property(body: PropertyCreate):
    if await Property.exists(name=body.name):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="name already in use")
    p = await Property.create(name=body.name)
    return _to_out(p)


@router.patch("/{property_id}", response_model=PropertyOut)
async def update_property(property_id: int, body: PropertyUpdate):
    p = await Property.get_or_none(id=property_id)
    if p is None:
        raise HTTPException(status_code=404)
    if body.name is not None and body.name != p.name:
        if await Property.exists(name=body.name):
            raise HTTPException(status_code=409, detail="name already in use")
        p.name = body.name
    if body.is_active is not None:
        p.is_active = body.is_active
    await p.save()
    return _to_out(p)
```

- [ ] **Step 3: Wire router in `backend/app/main.py`** (add `from app.routers.properties import router as properties_router` and `app.include_router(properties_router)`)

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_properties_router.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add admin-only properties router"
```

---

## Task 15: Topics router (admin-only CRUD, day-scoped)

**Files:**
- Create: `backend/app/routers/topics.py`, `backend/tests/test_topics_router.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Write failing test `backend/tests/test_topics_router.py`**

```python
from app.auth.security import hash_password
from app.models.topic import Topic
from app.models.user import User, UserRole


async def _admin_cookie(client):
    await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    return (
        await client.post("/api/auth/login", json={"email": "a@x.com", "password": "x"})
    ).cookies["session"]


async def test_list_topics_filtered_by_day(client):
    cookie = await _admin_cookie(client)
    await Topic.create(day_number=1, label="A", display_order=1)
    await Topic.create(day_number=2, label="B", display_order=1)
    resp = await client.get("/api/topics?day_number=1", cookies={"session": cookie})
    assert resp.json()["total"] == 1


async def test_create_topic(client):
    cookie = await _admin_cookie(client)
    resp = await client.post(
        "/api/topics",
        json={"day_number": 1, "label": "Refund", "display_order": 1},
        cookies={"session": cookie},
    )
    assert resp.status_code == 201
    assert resp.json()["label"] == "Refund"


async def test_update_topic(client):
    cookie = await _admin_cookie(client)
    t = await Topic.create(day_number=1, label="Old", display_order=1)
    resp = await client.patch(
        f"/api/topics/{t.id}",
        json={"label": "New", "display_order": 5, "is_active": False},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["label"] == "New"
    assert resp.json()["display_order"] == 5
    assert resp.json()["is_active"] is False
```

- [ ] **Step 2: Create `backend/app/routers/topics.py`**

```python
from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import require_admin_dep, require_mentor_or_admin_dep
from app.models.topic import Topic
from app.schemas.common import ListResponse
from app.schemas.topic import TopicCreate, TopicOut, TopicUpdate

router = APIRouter(prefix="/api/topics", tags=["topics"])


def _to_out(t: Topic) -> TopicOut:
    return TopicOut(
        id=t.id,
        day_number=t.day_number,
        label=t.label,
        display_order=t.display_order,
        is_active=t.is_active,
    )


@router.get(
    "",
    response_model=ListResponse[TopicOut],
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def list_topics(day_number: int | None = None, active_only: bool = False):
    qs = Topic.all().order_by("day_number", "display_order")
    if day_number is not None:
        qs = qs.filter(day_number=day_number)
    if active_only:
        qs = qs.filter(is_active=True)
    items = await qs
    return ListResponse[TopicOut](items=[_to_out(t) for t in items], total=len(items))


@router.post("", response_model=TopicOut, status_code=201, dependencies=[Depends(require_admin_dep)])
async def create_topic(body: TopicCreate):
    if body.day_number not in (1, 2, 3):
        raise HTTPException(status_code=400, detail="day_number must be 1, 2, or 3")
    t = await Topic.create(
        day_number=body.day_number, label=body.label, display_order=body.display_order
    )
    return _to_out(t)


@router.patch(
    "/{topic_id}", response_model=TopicOut, dependencies=[Depends(require_admin_dep)]
)
async def update_topic(topic_id: int, body: TopicUpdate):
    t = await Topic.get_or_none(id=topic_id)
    if t is None:
        raise HTTPException(status_code=404)
    if body.label is not None:
        t.label = body.label
    if body.display_order is not None:
        t.display_order = body.display_order
    if body.is_active is not None:
        t.is_active = body.is_active
    await t.save()
    return _to_out(t)
```

- [ ] **Step 3: Wire in `backend/app/main.py`**

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_topics_router.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add topics router with day filtering"
```

---

## Task 16: Mentees router

**Files:**
- Create: `backend/app/routers/mentees.py`, `backend/tests/test_mentees_router.py`
- Modify: `backend/app/main.py`

Mentees: list/get readable by any authenticated user (mentor or admin); create/update/soft-delete admin-only.

- [ ] **Step 1: Write failing test `backend/tests/test_mentees_router.py`**

```python
from datetime import date

from app.auth.security import hash_password
from app.models.mentee import Mentee
from app.models.property import Property
from app.models.user import User, UserRole


async def _admin_cookie(client):
    await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    return (
        await client.post("/api/auth/login", json={"email": "a@x.com", "password": "x"})
    ).cookies["session"]


async def _mentor_cookie(client):
    await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    return (
        await client.post("/api/auth/login", json={"email": "m@x.com", "password": "x"})
    ).cookies["session"]


async def test_list_mentees_visible_to_mentor(client):
    cookie = await _mentor_cookie(client)
    prop = await Property.create(name="P")
    await Mentee.create(
        full_name="Alice", email="a@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    resp = await client.get("/api/mentees", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json()["total"] == 1


async def test_mentor_cannot_create_mentee(client):
    cookie = await _mentor_cookie(client)
    prop = await Property.create(name="P")
    resp = await client.post(
        "/api/mentees",
        json={
            "full_name": "X",
            "email": "x@x.com",
            "mentoring_start_date": "2026-05-01",
            "property_id": prop.id,
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 403


async def test_admin_creates_mentee(client):
    cookie = await _admin_cookie(client)
    prop = await Property.create(name="P")
    resp = await client.post(
        "/api/mentees",
        json={
            "full_name": "Newbie",
            "email": "n@x.com",
            "mentoring_start_date": "2026-05-01",
            "property_id": prop.id,
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 201
    assert resp.json()["full_name"] == "Newbie"
    assert resp.json()["property"]["id"] == prop.id


async def test_soft_delete_mentee(client):
    cookie = await _admin_cookie(client)
    prop = await Property.create(name="P")
    m = await Mentee.create(
        full_name="X", email="x@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    resp = await client.delete(f"/api/mentees/{m.id}", cookies={"session": cookie})
    assert resp.status_code == 204
    listed = await client.get("/api/mentees", cookies={"session": cookie})
    assert listed.json()["total"] == 0
```

- [ ] **Step 2: Create `backend/app/routers/mentees.py`**

```python
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import require_admin_dep, require_mentor_or_admin_dep
from app.models.mentee import Mentee
from app.models.property import Property
from app.schemas.common import ListResponse
from app.schemas.mentee import MenteeCreate, MenteeOut, MenteeUpdate
from app.schemas.property import PropertyOut

router = APIRouter(prefix="/api/mentees", tags=["mentees"])


async def _to_out(m: Mentee) -> MenteeOut:
    p = await m.property
    return MenteeOut(
        id=m.id,
        full_name=m.full_name,
        email=m.email,
        avatar_url=m.avatar_url,
        mentoring_start_date=m.mentoring_start_date,
        property=PropertyOut(id=p.id, name=p.name, is_active=p.is_active),
    )


@router.get(
    "",
    response_model=ListResponse[MenteeOut],
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def list_mentees():
    items = await Mentee.filter(deleted_at__isnull=True).order_by("-mentoring_start_date", "id")
    return ListResponse[MenteeOut](
        items=[await _to_out(m) for m in items], total=len(items)
    )


@router.get(
    "/{mentee_id}",
    response_model=MenteeOut,
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def get_mentee(mentee_id: int):
    m = await Mentee.get_or_none(id=mentee_id, deleted_at__isnull=True)
    if m is None:
        raise HTTPException(status_code=404)
    return await _to_out(m)


@router.post(
    "",
    response_model=MenteeOut,
    status_code=201,
    dependencies=[Depends(require_admin_dep)],
)
async def create_mentee(body: MenteeCreate):
    prop = await Property.get_or_none(id=body.property_id)
    if prop is None:
        raise HTTPException(status_code=400, detail="property not found")
    m = await Mentee.create(
        full_name=body.full_name,
        email=body.email,
        avatar_url=body.avatar_url,
        mentoring_start_date=body.mentoring_start_date,
        property=prop,
    )
    return await _to_out(m)


@router.patch(
    "/{mentee_id}",
    response_model=MenteeOut,
    dependencies=[Depends(require_admin_dep)],
)
async def update_mentee(mentee_id: int, body: MenteeUpdate):
    m = await Mentee.get_or_none(id=mentee_id, deleted_at__isnull=True)
    if m is None:
        raise HTTPException(status_code=404)
    if body.full_name is not None:
        m.full_name = body.full_name
    if body.email is not None:
        m.email = body.email
    if body.avatar_url is not None:
        m.avatar_url = body.avatar_url
    if body.mentoring_start_date is not None:
        m.mentoring_start_date = body.mentoring_start_date
    if body.property_id is not None:
        prop = await Property.get_or_none(id=body.property_id)
        if prop is None:
            raise HTTPException(status_code=400, detail="property not found")
        m.property = prop
    await m.save()
    return await _to_out(m)


@router.delete(
    "/{mentee_id}",
    status_code=204,
    dependencies=[Depends(require_admin_dep)],
)
async def delete_mentee(mentee_id: int):
    m = await Mentee.get_or_none(id=mentee_id, deleted_at__isnull=True)
    if m is None:
        raise HTTPException(status_code=404)
    m.deleted_at = datetime.now(timezone.utc)
    await m.save()
```

- [ ] **Step 3: Wire in `backend/app/main.py`**

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_mentees_router.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add mentees router with soft-delete"
```

---

## Task 17: Shifts router

**Files:**
- Create: `backend/app/routers/shifts.py`, `backend/tests/test_shifts_router.py`
- Modify: `backend/app/main.py`

Shifts: read for any authenticated user; create/update admin-only.

- [ ] **Step 1: Write failing test `backend/tests/test_shifts_router.py`**

```python
from datetime import date

from app.auth.security import hash_password
from app.models.mentee import Mentee
from app.models.property import Property
from app.models.user import User, UserRole


async def _admin_cookie(client):
    await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    return (
        await client.post("/api/auth/login", json={"email": "a@x.com", "password": "x"})
    ).cookies["session"]


async def _make_mentor_and_mentee():
    mentor = await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    return mentor, mentee


async def test_create_shift(client):
    cookie = await _admin_cookie(client)
    mentor, mentee = await _make_mentor_and_mentee()
    resp = await client.post(
        "/api/shifts",
        json={
            "mentee_id": mentee.id,
            "day_number": 1,
            "shift_date": "2026-05-01",
            "mentor_id": mentor.id,
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 201
    assert resp.json()["day_number"] == 1


async def test_create_shift_duplicate_day_rejected(client):
    cookie = await _admin_cookie(client)
    mentor, mentee = await _make_mentor_and_mentee()
    payload = {
        "mentee_id": mentee.id,
        "day_number": 1,
        "shift_date": "2026-05-01",
        "mentor_id": mentor.id,
    }
    await client.post("/api/shifts", json=payload, cookies={"session": cookie})
    resp = await client.post("/api/shifts", json=payload, cookies={"session": cookie})
    assert resp.status_code == 409


async def test_list_shifts_for_mentee(client):
    cookie = await _admin_cookie(client)
    mentor, mentee = await _make_mentor_and_mentee()
    for d in (1, 2, 3):
        await client.post(
            "/api/shifts",
            json={
                "mentee_id": mentee.id,
                "day_number": d,
                "shift_date": f"2026-05-0{d}",
                "mentor_id": mentor.id,
            },
            cookies={"session": cookie},
        )
    resp = await client.get(
        f"/api/shifts?mentee_id={mentee.id}", cookies={"session": cookie}
    )
    assert resp.json()["total"] == 3


async def test_assigned_mentor_must_be_mentor_role(client):
    cookie = await _admin_cookie(client)
    _, mentee = await _make_mentor_and_mentee()
    admin = await User.get(email="a@x.com")
    resp = await client.post(
        "/api/shifts",
        json={
            "mentee_id": mentee.id,
            "day_number": 1,
            "shift_date": "2026-05-01",
            "mentor_id": admin.id,
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 400
```

- [ ] **Step 2: Create `backend/app/routers/shifts.py`**

```python
from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import require_admin_dep, require_mentor_or_admin_dep
from app.models.shift import Shift
from app.models.user import User, UserRole
from app.schemas.common import ListResponse
from app.schemas.shift import ShiftCreate, ShiftOut, ShiftUpdate

router = APIRouter(prefix="/api/shifts", tags=["shifts"])


async def _to_out(s: Shift) -> ShiftOut:
    return ShiftOut(
        id=s.id,
        mentee_id=s.mentee_id,
        day_number=s.day_number,
        shift_date=s.shift_date,
        mentor_id=s.mentor_id,
    )


@router.get(
    "",
    response_model=ListResponse[ShiftOut],
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def list_shifts(
    mentee_id: int | None = None,
    mentor_id: int | None = None,
    shift_date: str | None = None,
):
    qs = Shift.all().order_by("shift_date", "day_number")
    if mentee_id is not None:
        qs = qs.filter(mentee_id=mentee_id)
    if mentor_id is not None:
        qs = qs.filter(mentor_id=mentor_id)
    if shift_date is not None:
        qs = qs.filter(shift_date=shift_date)
    items = await qs
    return ListResponse[ShiftOut](items=[await _to_out(s) for s in items], total=len(items))


@router.post(
    "",
    response_model=ShiftOut,
    status_code=201,
    dependencies=[Depends(require_admin_dep)],
)
async def create_shift(body: ShiftCreate):
    if body.day_number not in (1, 2, 3):
        raise HTTPException(status_code=400, detail="day_number must be 1, 2, or 3")
    mentor = await User.get_or_none(id=body.mentor_id)
    if mentor is None or mentor.role != UserRole.MENTOR:
        raise HTTPException(status_code=400, detail="mentor_id must reference a mentor user")
    if await Shift.exists(mentee_id=body.mentee_id, day_number=body.day_number):
        raise HTTPException(status_code=409, detail="shift already exists for this mentee/day")
    s = await Shift.create(
        mentee_id=body.mentee_id,
        day_number=body.day_number,
        shift_date=body.shift_date,
        mentor_id=body.mentor_id,
    )
    return await _to_out(s)


@router.patch(
    "/{shift_id}",
    response_model=ShiftOut,
    dependencies=[Depends(require_admin_dep)],
)
async def update_shift(shift_id: int, body: ShiftUpdate):
    s = await Shift.get_or_none(id=shift_id)
    if s is None:
        raise HTTPException(status_code=404)
    if body.shift_date is not None:
        s.shift_date = body.shift_date
    if body.mentor_id is not None:
        mentor = await User.get_or_none(id=body.mentor_id)
        if mentor is None or mentor.role != UserRole.MENTOR:
            raise HTTPException(status_code=400, detail="mentor_id must reference a mentor user")
        s.mentor_id = body.mentor_id
    await s.save()
    return await _to_out(s)
```

- [ ] **Step 3: Wire in `backend/app/main.py`**

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_shifts_router.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add shifts router with mentor-role validation"
```

---

## Task 18: Scorecard validation service

**Files:**
- Create: `backend/app/services/__init__.py`, `backend/app/services/scorecard_validation.py`, `backend/tests/test_scorecard_validation.py`

- [ ] **Step 1: Create `backend/app/services/__init__.py`** (empty)

- [ ] **Step 2: Write failing test `backend/tests/test_scorecard_validation.py`**

```python
from datetime import date

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.scorecard import CRITERION_KEYS, CriterionKey, Scorecard, ScorecardCriterion
from app.models.shift import Shift
from app.models.topic import Topic, TopicResponse, TopicResponseStatus
from app.models.user import User, UserRole
from app.services.scorecard_validation import (
    SubmissionValidationError,
    validate_for_submission,
)


async def _scorecard_with_all_criteria_filled():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="m@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    sc = await Scorecard.create(shift=shift, created_by=mentor)
    sc.strengths = "Good"
    sc.areas_for_improvement = "More speed"
    await sc.save()
    for k in CRITERION_KEYS:
        await ScorecardCriterion.create(
            scorecard=sc,
            criterion_key=CriterionKey(k),
            score=4,
            comment="ok",
        )
    return sc, shift, mentor


async def test_passes_when_complete_and_topics_responded():
    sc, shift, mentor = await _scorecard_with_all_criteria_filled()
    # No active topics for day 1 -> nothing required
    errors = await validate_for_submission(sc)
    assert errors == []


async def test_fails_when_strengths_empty():
    sc, _, _ = await _scorecard_with_all_criteria_filled()
    sc.strengths = ""
    await sc.save()
    errors = await validate_for_submission(sc)
    assert any(e.field == "strengths" for e in errors)


async def test_fails_when_criterion_missing_comment():
    sc, _, _ = await _scorecard_with_all_criteria_filled()
    crit = await ScorecardCriterion.filter(scorecard=sc).first()
    crit.comment = ""
    await crit.save()
    errors = await validate_for_submission(sc)
    assert any(e.field.startswith("criteria.") for e in errors)


async def test_fails_when_active_topic_unanswered():
    sc, shift, mentor = await _scorecard_with_all_criteria_filled()
    await Topic.create(day_number=1, label="Refund", display_order=1)
    errors = await validate_for_submission(sc)
    assert any(e.field == "topic_responses" for e in errors)


async def test_passes_with_all_topics_responded():
    sc, shift, mentor = await _scorecard_with_all_criteria_filled()
    topic = await Topic.create(day_number=1, label="Refund", display_order=1)
    from datetime import datetime, timezone

    await TopicResponse.create(
        shift=shift,
        topic=topic,
        status=TopicResponseStatus.COVERED,
        responded_by=mentor,
        responded_at=datetime.now(timezone.utc),
    )
    errors = await validate_for_submission(sc)
    assert errors == []
```

- [ ] **Step 3: Create `backend/app/services/scorecard_validation.py`**

```python
from dataclasses import dataclass

from app.models.scorecard import CRITERION_KEYS, Scorecard
from app.models.topic import Topic, TopicResponse


@dataclass
class ValidationError:
    field: str
    message: str


class SubmissionValidationError(Exception):
    def __init__(self, errors: list[ValidationError]):
        self.errors = errors
        super().__init__(f"validation failed: {len(errors)} errors")


async def validate_for_submission(scorecard: Scorecard) -> list[ValidationError]:
    errors: list[ValidationError] = []

    if not (scorecard.strengths or "").strip():
        errors.append(ValidationError("strengths", "must not be empty"))
    if not (scorecard.areas_for_improvement or "").strip():
        errors.append(ValidationError("areas_for_improvement", "must not be empty"))

    criteria = await scorecard.criteria.all()
    by_key = {c.criterion_key.value: c for c in criteria}
    for key in CRITERION_KEYS:
        c = by_key.get(key)
        if c is None or c.score is None:
            errors.append(ValidationError(f"criteria.{key}.score", "score required"))
        if c is None or not (c.comment or "").strip():
            errors.append(ValidationError(f"criteria.{key}.comment", "comment required"))

    shift = await scorecard.shift
    active_topic_ids = set(
        await Topic.filter(day_number=shift.day_number, is_active=True).values_list(
            "id", flat=True
        )
    )
    responded_topic_ids = set(
        await TopicResponse.filter(shift_id=shift.id).values_list("topic_id", flat=True)
    )
    if not active_topic_ids.issubset(responded_topic_ids):
        errors.append(
            ValidationError("topic_responses", "all active topics must have a response")
        )

    return errors
```

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_scorecard_validation.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add scorecard submission validation service"
```

---

## Task 19: Scorecards router (lazy-create, autosave, submit)

**Files:**
- Create: `backend/app/routers/scorecards.py`, `backend/tests/test_scorecards_router.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Write failing test `backend/tests/test_scorecards_router.py`**

```python
from datetime import date, datetime, timedelta, timezone

from app.auth.security import hash_password
from app.models.mentee import Mentee
from app.models.property import Property
from app.models.scorecard import ScorecardStatus
from app.models.shift import Shift
from app.models.user import User, UserRole


async def _login(client, email, password="x"):
    return (
        await client.post("/api/auth/login", json={"email": email, "password": password})
    ).cookies["session"]


async def _setup():
    mentor = await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    other = await User.create(
        email="m2@x.com", password_hash=hash_password("x"), full_name="M2", role=UserRole.MENTOR
    )
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    return mentor, other, shift


async def test_get_or_create_scorecard_lazy(client):
    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    resp = await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "draft"
    assert len(body["criteria"]) == 6


async def test_other_mentor_can_read_but_not_write(client):
    mentor, other, shift = await _setup()
    own_cookie = await _login(client, "m@x.com")
    other_cookie = await _login(client, "m2@x.com")
    # Mentor opens form -> scorecard created
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": own_cookie})
    # Other mentor can READ
    resp = await client.get(
        f"/api/scorecards/by-shift/{shift.id}", cookies={"session": other_cookie}
    )
    assert resp.status_code == 200
    # But cannot PATCH
    resp = await client.patch(
        f"/api/scorecards/by-shift/{shift.id}",
        json={"strengths": "x"},
        cookies={"session": other_cookie},
    )
    assert resp.status_code == 403


async def test_autosave_updates_fields(client):
    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    resp = await client.patch(
        f"/api/scorecards/by-shift/{shift.id}",
        json={
            "strengths": "Strong empathy",
            "criteria": [{"criterion_key": "tech_proficiency", "score": 4, "comment": "good"}],
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["strengths"] == "Strong empathy"
    tech = next(c for c in body["criteria"] if c["criterion_key"] == "tech_proficiency")
    assert tech["score"] == 4


async def test_submit_validation_rejects_incomplete(client):
    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    resp = await client.post(
        f"/api/scorecards/by-shift/{shift.id}/submit", cookies={"session": cookie}
    )
    assert resp.status_code == 400
    assert "errors" in resp.json()


async def test_submit_succeeds_when_complete(client):
    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    payload = {
        "strengths": "ok",
        "areas_for_improvement": "ok",
        "criteria": [
            {"criterion_key": k, "score": 4, "comment": "ok"}
            for k in [
                "tech_proficiency",
                "tone_cascades",
                "attention",
                "learning_curve",
                "productivity_pace",
                "discipline_engagement",
            ]
        ],
    }
    await client.patch(
        f"/api/scorecards/by-shift/{shift.id}", json=payload, cookies={"session": cookie}
    )
    resp = await client.post(
        f"/api/scorecards/by-shift/{shift.id}/submit", cookies={"session": cookie}
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "submitted"


async def test_locked_scorecard_rejects_edits(client):
    from app.models.scorecard import Scorecard

    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    sc = await Scorecard.get(shift_id=shift.id)
    sc.status = ScorecardStatus.LOCKED
    sc.submitted_at = datetime.now(timezone.utc) - timedelta(hours=25)
    sc.locked_at = datetime.now(timezone.utc)
    await sc.save()
    resp = await client.patch(
        f"/api/scorecards/by-shift/{shift.id}",
        json={"strengths": "y"},
        cookies={"session": cookie},
    )
    assert resp.status_code == 409
```

- [ ] **Step 2: Create `backend/app/routers/scorecards.py`**

```python
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import current_user, require_mentor_or_admin_dep
from app.models.scorecard import (
    CRITERION_KEYS,
    CriterionKey,
    Scorecard,
    ScorecardCriterion,
    ScorecardStatus,
)
from app.models.shift import Shift
from app.models.user import User, UserRole
from app.schemas.scorecard import CriterionOut, ScorecardDraftUpdate, ScorecardOut
from app.services.scorecard_validation import validate_for_submission

router = APIRouter(prefix="/api/scorecards", tags=["scorecards"])


async def _to_out(sc: Scorecard) -> ScorecardOut:
    criteria = await sc.criteria.all().order_by("id")
    return ScorecardOut(
        id=sc.id,
        shift_id=sc.shift_id,
        status=sc.status,
        submitted_at=sc.submitted_at,
        locked_at=sc.locked_at,
        strengths=sc.strengths,
        areas_for_improvement=sc.areas_for_improvement,
        criteria=[
            CriterionOut(
                criterion_key=c.criterion_key, score=c.score, comment=c.comment
            )
            for c in criteria
        ],
        updated_at=sc.updated_at,
    )


async def _get_or_create(shift: Shift, user: User) -> Scorecard:
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is not None:
        return sc
    sc = await Scorecard.create(shift=shift, created_by=user)
    for k in CRITERION_KEYS:
        await ScorecardCriterion.create(scorecard=sc, criterion_key=CriterionKey(k))
    return sc


@router.get(
    "/by-shift/{shift_id}",
    response_model=ScorecardOut,
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def get_by_shift(shift_id: int, user: User = Depends(current_user)):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    # Only the assigned mentor lazily creates a scorecard; others must read existing only.
    if shift.mentor_id == user.id:
        sc = await _get_or_create(shift, user)
    else:
        sc = await Scorecard.get_or_none(shift_id=shift.id)
        if sc is None:
            raise HTTPException(status_code=404)
    return await _to_out(sc)


@router.patch("/by-shift/{shift_id}", response_model=ScorecardOut)
async def update_draft(
    shift_id: int,
    body: ScorecardDraftUpdate,
    user: User = Depends(current_user),
):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    if user.role != UserRole.MENTOR or shift.mentor_id != user.id:
        raise HTTPException(status_code=403, detail="only the assigned mentor can edit")
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is None:
        raise HTTPException(status_code=404)
    if sc.status == ScorecardStatus.LOCKED:
        raise HTTPException(status_code=409, detail="scorecard is locked")
    if body.strengths is not None:
        sc.strengths = body.strengths
    if body.areas_for_improvement is not None:
        sc.areas_for_improvement = body.areas_for_improvement
    await sc.save()
    if body.criteria:
        for incoming in body.criteria:
            crit = await ScorecardCriterion.get_or_none(
                scorecard=sc, criterion_key=incoming.criterion_key
            )
            if crit is None:
                continue  # criterion key unknown
            if incoming.score is not None:
                crit.score = incoming.score
            if incoming.comment is not None:
                crit.comment = incoming.comment
            await crit.save()
    return await _to_out(sc)


@router.post("/by-shift/{shift_id}/submit", response_model=ScorecardOut)
async def submit_scorecard(shift_id: int, user: User = Depends(current_user)):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    if user.role != UserRole.MENTOR or shift.mentor_id != user.id:
        raise HTTPException(status_code=403)
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is None:
        raise HTTPException(status_code=404)
    if sc.status == ScorecardStatus.LOCKED:
        raise HTTPException(status_code=409, detail="scorecard is locked")
    errors = await validate_for_submission(sc)
    if errors:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "validation failed",
                "errors": [{"field": e.field, "message": e.message} for e in errors],
            },
        )
    if sc.status == ScorecardStatus.DRAFT:
        sc.status = ScorecardStatus.SUBMITTED
        sc.submitted_at = datetime.now(timezone.utc)
        await sc.save()
    # Trigger day-complete notification check (sync path)
    from app.services.notification_trigger import maybe_notify_day_complete

    await maybe_notify_day_complete(shift.shift_date)
    return await _to_out(sc)
```

- [ ] **Step 3: Wire in `backend/app/main.py`**

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_scorecards_router.py -v`
Expected: PASS (the notification-trigger import will fail until Task 22; if running this task in isolation, stub the function temporarily — see note).

> **Note:** If executing tasks strictly in order, create a stub `app/services/notification_trigger.py` containing `async def maybe_notify_day_complete(d): pass` now, and replace it in Task 22.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add scorecards router with lazy-create, autosave, submit"
```

---

## Task 20: Topic responses router

**Files:**
- Create: `backend/app/routers/topic_responses.py`, `backend/tests/test_topic_responses_router.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Write failing test `backend/tests/test_topic_responses_router.py`**

```python
from datetime import date

from app.auth.security import hash_password
from app.models.mentee import Mentee
from app.models.property import Property
from app.models.shift import Shift
from app.models.topic import Topic, TopicResponseStatus
from app.models.user import User, UserRole


async def _login(client, email, password="x"):
    return (
        await client.post("/api/auth/login", json={"email": email, "password": password})
    ).cookies["session"]


async def _setup_shift_with_topic():
    mentor = await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    topic = await Topic.create(day_number=1, label="Refund", display_order=1)
    return mentor, shift, topic


async def test_upsert_topic_response(client):
    mentor, shift, topic = await _setup_shift_with_topic()
    cookie = await _login(client, "m@x.com")
    resp = await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "covered"},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "covered"


async def test_upsert_changes_status(client):
    mentor, shift, topic = await _setup_shift_with_topic()
    cookie = await _login(client, "m@x.com")
    await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "covered"},
        cookies={"session": cookie},
    )
    resp = await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "not_covered", "reason": "ran out of time"},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "not_covered"
    assert resp.json()["reason"] == "ran out of time"


async def test_other_mentor_cannot_upsert(client):
    mentor, shift, topic = await _setup_shift_with_topic()
    other = await User.create(
        email="o@x.com", password_hash=hash_password("x"), full_name="O", role=UserRole.MENTOR
    )
    cookie = await _login(client, "o@x.com")
    resp = await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "covered"},
        cookies={"session": cookie},
    )
    assert resp.status_code == 403


async def test_list_topic_responses_for_shift(client):
    mentor, shift, topic = await _setup_shift_with_topic()
    cookie = await _login(client, "m@x.com")
    await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "covered"},
        cookies={"session": cookie},
    )
    resp = await client.get(
        f"/api/shifts/{shift.id}/topic-responses", cookies={"session": cookie}
    )
    assert resp.status_code == 200
    assert resp.json()["total"] == 1
```

- [ ] **Step 2: Create `backend/app/routers/topic_responses.py`**

```python
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import current_user, require_mentor_or_admin_dep
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.shift import Shift
from app.models.topic import Topic, TopicResponse
from app.models.user import User, UserRole
from app.schemas.common import ListResponse
from app.schemas.topic import TopicResponseOut, TopicResponseUpsert

router = APIRouter(prefix="/api/shifts", tags=["topic_responses"])


def _to_out(r: TopicResponse) -> TopicResponseOut:
    return TopicResponseOut(
        id=r.id,
        topic_id=r.topic_id,
        status=r.status,
        reason=r.reason,
        responded_at=r.responded_at,
    )


@router.get(
    "/{shift_id}/topic-responses",
    response_model=ListResponse[TopicResponseOut],
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def list_responses(shift_id: int):
    items = await TopicResponse.filter(shift_id=shift_id).order_by("topic_id")
    return ListResponse[TopicResponseOut](
        items=[_to_out(r) for r in items], total=len(items)
    )


@router.put("/{shift_id}/topic-responses", response_model=TopicResponseOut)
async def upsert_response(
    shift_id: int, body: TopicResponseUpsert, user: User = Depends(current_user)
):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    if user.role != UserRole.MENTOR or shift.mentor_id != user.id:
        raise HTTPException(status_code=403)
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is not None and sc.status == ScorecardStatus.LOCKED:
        raise HTTPException(status_code=409, detail="scorecard is locked")
    topic = await Topic.get_or_none(id=body.topic_id)
    if topic is None or topic.day_number != shift.day_number:
        raise HTTPException(status_code=400, detail="topic not valid for this shift")

    existing = await TopicResponse.get_or_none(shift_id=shift.id, topic_id=topic.id)
    now = datetime.now(timezone.utc)
    if existing:
        existing.status = body.status
        existing.reason = body.reason
        existing.responded_by = user
        existing.responded_at = now
        await existing.save()
        return _to_out(existing)
    created = await TopicResponse.create(
        shift=shift,
        topic=topic,
        status=body.status,
        reason=body.reason,
        responded_by=user,
        responded_at=now,
    )
    return _to_out(created)
```

- [ ] **Step 3: Wire in `backend/app/main.py`**

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_topic_responses_router.py -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend && git commit -m "feat(backend): add topic-response upsert per shift"
```

---

## Task 21: Auto-lock background job (24h after submit)

**Files:**
- Create: `backend/app/jobs/__init__.py`, `backend/app/jobs/scheduler.py`, `backend/tests/test_lock_job.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Create `backend/app/jobs/__init__.py`** (empty)

- [ ] **Step 2: Write failing test `backend/tests/test_lock_job.py`**

```python
from datetime import datetime, timedelta, timezone

from app.jobs.scheduler import lock_expired_scorecards
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.user import User, UserRole


async def _scorecard_submitted_hours_ago(hours: int) -> Scorecard:
    from datetime import date
    from app.models.mentee import Mentee
    from app.models.property import Property
    from app.models.shift import Shift

    mentor = await User.create(
        email=f"m{hours}@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    prop = await Property.create(name=f"P{hours}")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    sc = await Scorecard.create(shift=shift, created_by=mentor)
    sc.status = ScorecardStatus.SUBMITTED
    sc.submitted_at = datetime.now(timezone.utc) - timedelta(hours=hours)
    await sc.save()
    return sc


async def test_locks_scorecards_older_than_24h():
    sc = await _scorecard_submitted_hours_ago(25)
    await lock_expired_scorecards()
    sc = await Scorecard.get(id=sc.id)
    assert sc.status == ScorecardStatus.LOCKED
    assert sc.locked_at is not None


async def test_does_not_lock_recent_submissions():
    sc = await _scorecard_submitted_hours_ago(5)
    await lock_expired_scorecards()
    sc = await Scorecard.get(id=sc.id)
    assert sc.status == ScorecardStatus.SUBMITTED


async def test_does_not_touch_drafts():
    from datetime import date
    from app.models.mentee import Mentee
    from app.models.property import Property
    from app.models.shift import Shift

    mentor = await User.create(
        email="d@x.com", password_hash="x", full_name="D", role=UserRole.MENTOR
    )
    prop = await Property.create(name="PD")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    sc = await Scorecard.create(shift=shift, created_by=mentor)
    await lock_expired_scorecards()
    sc = await Scorecard.get(id=sc.id)
    assert sc.status == ScorecardStatus.DRAFT
```

- [ ] **Step 3: Create `backend/app/jobs/scheduler.py`**

```python
from datetime import datetime, timedelta, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.models.scorecard import Scorecard, ScorecardStatus

_scheduler: AsyncIOScheduler | None = None


async def lock_expired_scorecards() -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    expired = await Scorecard.filter(
        status=ScorecardStatus.SUBMITTED, submitted_at__lt=cutoff
    )
    now = datetime.now(timezone.utc)
    for sc in expired:
        sc.status = ScorecardStatus.LOCKED
        sc.locked_at = now
        await sc.save()
    return len(expired)


async def detect_day_complete_periodic() -> None:
    from app.services.notification_trigger import scan_recent_dates_for_completion

    await scan_recent_dates_for_completion()


def start_scheduler() -> AsyncIOScheduler:
    global _scheduler
    if _scheduler is not None:
        return _scheduler
    sched = AsyncIOScheduler(timezone="UTC")
    sched.add_job(lock_expired_scorecards, "interval", minutes=15, id="lock_expired")
    sched.add_job(detect_day_complete_periodic, "interval", minutes=30, id="day_complete")
    sched.start()
    _scheduler = sched
    return sched


def stop_scheduler() -> None:
    global _scheduler
    if _scheduler is not None:
        _scheduler.shutdown(wait=False)
        _scheduler = None
```

- [ ] **Step 4: Wire scheduler lifecycle in `backend/app/main.py`**

```python
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.auth.routes import router as auth_router
from app.config import get_settings
from app.db import init_db
from app.jobs.scheduler import start_scheduler, stop_scheduler
from app.routers.mentees import router as mentees_router
from app.routers.properties import router as properties_router
from app.routers.scorecards import router as scorecards_router
from app.routers.shifts import router as shifts_router
from app.routers.topic_responses import router as topic_responses_router
from app.routers.topics import router as topics_router
from app.routers.users import router as users_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    if get_settings().environment != "test":
        start_scheduler()
    yield
    stop_scheduler()


def create_app() -> FastAPI:
    app = FastAPI(title="Mentor Evaluation API", lifespan=lifespan)
    init_db(app)
    app.include_router(auth_router)
    app.include_router(users_router)
    app.include_router(properties_router)
    app.include_router(topics_router)
    app.include_router(mentees_router)
    app.include_router(shifts_router)
    app.include_router(scorecards_router)
    app.include_router(topic_responses_router)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
```

(Note: `environment="test"` skips scheduler in tests; tests should set `ENVIRONMENT=test` or call jobs directly.)

- [ ] **Step 5: Run tests**

Run: `cd backend && ENVIRONMENT=test pytest tests/test_lock_job.py -v`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend && git commit -m "feat(backend): add APScheduler with 24h auto-lock job"
```

---

## Task 22: Day-complete notification trigger

**Files:**
- Create: `backend/app/services/notification_trigger.py`, `backend/tests/test_notification_trigger.py`

- [ ] **Step 1: Replace stub `backend/app/services/notification_trigger.py`** (if created in Task 19)

```python
from datetime import date, datetime, timedelta, timezone

from app.models.notification import Notification, NotificationType
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.shift import Shift
from app.models.user import User, UserRole


async def maybe_notify_day_complete(shift_date: date) -> bool:
    """If every shift on shift_date has a submitted-or-locked scorecard,
    create one notification per admin user (idempotent).
    Returns True if a new batch of notifications was created."""
    shifts = await Shift.filter(shift_date=shift_date).only("id")
    if not shifts:
        return False
    shift_ids = [s.id for s in shifts]
    completed_count = await Scorecard.filter(
        shift_id__in=shift_ids,
        status__in=[ScorecardStatus.SUBMITTED, ScorecardStatus.LOCKED],
    ).count()
    if completed_count != len(shift_ids):
        return False

    iso = shift_date.isoformat()
    already = await Notification.filter(
        type=NotificationType.DAY_ALL_SUBMITTED,
        payload_json__shift_date=iso,
    ).exists()
    if already:
        return False

    admins = await User.filter(role=UserRole.ADMIN, is_active=True)
    for admin in admins:
        await Notification.create(
            user=admin,
            type=NotificationType.DAY_ALL_SUBMITTED,
            payload_json={"shift_date": iso, "shift_count": len(shift_ids)},
        )
    return True


async def scan_recent_dates_for_completion(days_back: int = 7) -> int:
    """Backstop: scan recent shift_dates for day-complete state."""
    cutoff = (datetime.now(timezone.utc).date() - timedelta(days=days_back))
    dates = await Shift.filter(shift_date__gte=cutoff).distinct().values_list(
        "shift_date", flat=True
    )
    fired = 0
    for d in set(dates):
        if await maybe_notify_day_complete(d):
            fired += 1
    return fired
```

- [ ] **Step 2: Write failing test `backend/tests/test_notification_trigger.py`**

```python
from datetime import date

from app.models.mentee import Mentee
from app.models.notification import Notification, NotificationType
from app.models.property import Property
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.shift import Shift
from app.models.user import User, UserRole
from app.services.notification_trigger import (
    maybe_notify_day_complete,
    scan_recent_dates_for_completion,
)


async def _shift_with_scorecard(status, day_number, shift_date, prefix):
    mentor = await User.create(
        email=f"{prefix}@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    prop = await Property.create(name=f"P{prefix}")
    mentee = await Mentee.create(
        full_name="N", email=f"n{prefix}@x.com", mentoring_start_date=shift_date, property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=day_number, shift_date=shift_date, mentor=mentor
    )
    sc = await Scorecard.create(shift=shift, created_by=mentor)
    sc.status = status
    await sc.save()
    return shift


async def test_no_notification_when_drafts_exist():
    d = date(2026, 5, 1)
    await User.create(email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN)
    await _shift_with_scorecard(ScorecardStatus.SUBMITTED, 1, d, "a")
    await _shift_with_scorecard(ScorecardStatus.DRAFT, 1, d, "b")
    fired = await maybe_notify_day_complete(d)
    assert fired is False
    assert await Notification.all().count() == 0


async def test_notification_fires_for_admin_when_all_submitted():
    d = date(2026, 5, 1)
    admin = await User.create(
        email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN
    )
    await _shift_with_scorecard(ScorecardStatus.SUBMITTED, 1, d, "a")
    await _shift_with_scorecard(ScorecardStatus.LOCKED, 1, d, "b")
    fired = await maybe_notify_day_complete(d)
    assert fired is True
    n = await Notification.get(user=admin)
    assert n.type == NotificationType.DAY_ALL_SUBMITTED
    assert n.payload_json["shift_date"] == "2026-05-01"
    assert n.payload_json["shift_count"] == 2


async def test_notification_idempotent():
    d = date(2026, 5, 1)
    await User.create(email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN)
    await _shift_with_scorecard(ScorecardStatus.SUBMITTED, 1, d, "a")
    await maybe_notify_day_complete(d)
    fired_again = await maybe_notify_day_complete(d)
    assert fired_again is False
    assert await Notification.all().count() == 1


async def test_periodic_scan():
    d = date(2026, 5, 1)
    await User.create(email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN)
    await _shift_with_scorecard(ScorecardStatus.SUBMITTED, 1, d, "a")
    fired = await scan_recent_dates_for_completion(days_back=3650)
    assert fired == 1
```

- [ ] **Step 3: Run tests**

Run: `cd backend && pytest tests/test_notification_trigger.py -v`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add backend && git commit -m "feat(backend): add day-complete notification trigger"
```

---

## Task 23: Notifications router

**Files:**
- Create: `backend/app/routers/notifications.py`, `backend/tests/test_notifications_router.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Write failing test `backend/tests/test_notifications_router.py`**

```python
from app.auth.security import hash_password
from app.models.notification import Notification, NotificationType
from app.models.user import User, UserRole


async def _login(client, email, password="x"):
    return (
        await client.post("/api/auth/login", json={"email": email, "password": password})
    ).cookies["session"]


async def test_admin_lists_only_own_notifications(client):
    a = await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    b = await User.create(
        email="b@x.com", password_hash=hash_password("x"), full_name="B", role=UserRole.ADMIN
    )
    await Notification.create(
        user=a, type=NotificationType.DAY_ALL_SUBMITTED, payload_json={"shift_date": "2026-05-01"}
    )
    await Notification.create(
        user=b, type=NotificationType.DAY_ALL_SUBMITTED, payload_json={"shift_date": "2026-05-01"}
    )
    cookie = await _login(client, "a@x.com")
    resp = await client.get("/api/notifications", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json()["total"] == 1


async def test_mentor_forbidden(client):
    await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    cookie = await _login(client, "m@x.com")
    resp = await client.get("/api/notifications", cookies={"session": cookie})
    assert resp.status_code == 403


async def test_mark_read(client):
    a = await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    n = await Notification.create(
        user=a, type=NotificationType.DAY_ALL_SUBMITTED, payload_json={"shift_date": "2026-05-01"}
    )
    cookie = await _login(client, "a@x.com")
    resp = await client.post(
        f"/api/notifications/{n.id}/read", cookies={"session": cookie}
    )
    assert resp.status_code == 204
    n2 = await Notification.get(id=n.id)
    assert n2.read_at is not None
```

- [ ] **Step 2: Create `backend/app/routers/notifications.py`**

```python
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import current_user, require_admin_dep
from app.models.notification import Notification
from app.models.user import User
from app.schemas.common import ListResponse
from app.schemas.notification import NotificationOut

router = APIRouter(
    prefix="/api/notifications",
    tags=["notifications"],
    dependencies=[Depends(require_admin_dep)],
)


def _to_out(n: Notification) -> NotificationOut:
    return NotificationOut(
        id=n.id,
        type=n.type.value,
        payload_json=n.payload_json,
        read_at=n.read_at,
        created_at=n.created_at,
    )


@router.get("", response_model=ListResponse[NotificationOut])
async def list_notifications(user: User = Depends(current_user)):
    items = await Notification.filter(user_id=user.id).order_by("-created_at")
    return ListResponse[NotificationOut](items=[_to_out(n) for n in items], total=len(items))


@router.post("/{notification_id}/read", status_code=204)
async def mark_read(notification_id: int, user: User = Depends(current_user)):
    n = await Notification.get_or_none(id=notification_id, user_id=user.id)
    if n is None:
        raise HTTPException(status_code=404)
    if n.read_at is None:
        n.read_at = datetime.now(timezone.utc)
        await n.save()
```

- [ ] **Step 3: Wire in `backend/app/main.py`**

- [ ] **Step 4: Run tests**

Run: `cd backend && pytest tests/test_notifications_router.py -v`
Expected: PASS.

- [ ] **Step 5: Run full backend suite**

Run: `cd backend && pytest -v`
Expected: all green.

- [ ] **Step 6: Commit**

```bash
git add backend && git commit -m "feat(backend): add notifications router (admin-only)"
```

---

## Task 24: Frontend scaffolding (Vite + React + TS + Tailwind)

**Files:**
- Create: `frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/tsconfig.node.json`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`, `frontend/index.html`, `frontend/src/main.tsx`, `frontend/src/index.css`, `frontend/src/App.tsx`

- [ ] **Step 1: Scaffold via Vite**

Run:
```bash
cd /Users/temporary/mentors && npm create vite@latest frontend -- --template react-ts
```
Expected: creates `frontend/` directory.

- [ ] **Step 2: Install dependencies**

Run:
```bash
cd frontend && npm install && npm install -D tailwindcss postcss autoprefixer @types/node vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 3: Initialize Tailwind**

Run: `cd frontend && npx tailwindcss init -p`

- [ ] **Step 4: Update `frontend/tailwind.config.js`**

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
```

- [ ] **Step 5: Update `frontend/src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  @apply bg-slate-50 text-slate-900;
  font-family: system-ui, -apple-system, sans-serif;
}
```

- [ ] **Step 6: Configure dev proxy in `frontend/vite.config.ts`**

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:8000",
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
  },
});
```

- [ ] **Step 7: Create `frontend/src/test-setup.ts`**

```typescript
import "@testing-library/jest-dom";
```

- [ ] **Step 8: Replace `frontend/src/App.tsx`**

```typescript
export default function App() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Mentor Evaluation</h1>
    </div>
  );
}
```

- [ ] **Step 9: Verify build**

Run: `cd frontend && npm run build`
Expected: builds successfully into `frontend/dist/`.

- [ ] **Step 10: Add npm scripts in `frontend/package.json`**

Ensure these exist:
```json
"scripts": {
  "dev": "vite",
  "build": "tsc -b && vite build",
  "test": "vitest run",
  "test:watch": "vitest"
}
```

- [ ] **Step 11: Commit**

```bash
git add frontend && git commit -m "chore(frontend): scaffold Vite + React + TS + Tailwind"
```

---

## Task 25: API client + auth context + login page

**Files:**
- Create: `frontend/src/api.ts`, `frontend/src/auth/AuthContext.tsx`, `frontend/src/pages/LoginPage.tsx`, `frontend/src/auth/AuthContext.test.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/api.ts`**

```typescript
export type ApiError = { status: number; message: string; details?: unknown };

export async function api<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const resp = await fetch(`/api${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    ...init,
  });
  if (!resp.ok) {
    let body: unknown = undefined;
    try {
      body = await resp.json();
    } catch {
      // ignore
    }
    const err: ApiError = {
      status: resp.status,
      message: (body as { detail?: string })?.detail || resp.statusText,
      details: body,
    };
    throw err;
  }
  if (resp.status === 204) return undefined as T;
  return resp.json();
}
```

- [ ] **Step 2: Create `frontend/src/auth/AuthContext.tsx`**

```typescript
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../api";

export type User = {
  id: number;
  email: string;
  full_name: string;
  role: "mentor" | "admin";
  avatar_url: string | null;
};

type AuthState = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const { user } = await api<{ user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setUser(user);
  };

  const logout = async () => {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
  };

  return (
    <AuthCtx.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
```

- [ ] **Step 3: Create `frontend/src/pages/LoginPage.tsx`**

```typescript
import { useState } from "react";
import { useAuth } from "../auth/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(email, password);
    } catch (err) {
      setError("Invalid credentials");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-sm rounded-lg bg-white p-6 shadow"
      >
        <h1 className="mb-4 text-xl font-bold">Sign in</h1>
        <label className="block text-sm font-medium">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-3 mt-1 w-full rounded border px-3 py-2"
        />
        <label className="block text-sm font-medium">Password</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-4 mt-1 w-full rounded border px-3 py-2"
        />
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded bg-blue-600 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Update `frontend/src/App.tsx`**

```typescript
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { LoginPage } from "./pages/LoginPage";

function Inner() {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <LoginPage />;
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Welcome, {user.full_name}</h1>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Inner />
    </AuthProvider>
  );
}
```

- [ ] **Step 5: Smoke test**

Run backend: `cd backend && uvicorn app.main:app --reload`
Run frontend: `cd frontend && npm run dev`
In another terminal, create a user via API directly:
```bash
# Create the first admin manually via Python REPL or seed script (see Task 38)
```
Open http://localhost:5173 and verify login form renders.

- [ ] **Step 6: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add api client, auth context, login page"
```

---

## Task 26: Layout, sidebar, route protection

**Files:**
- Create: `frontend/src/components/Layout.tsx`, `frontend/src/components/Sidebar.tsx`, `frontend/src/components/RequireAuth.tsx`
- Modify: `frontend/src/App.tsx`, `frontend/package.json` (add `react-router-dom`)

- [ ] **Step 1: Install router**

Run: `cd frontend && npm install react-router-dom`

- [ ] **Step 2: Create `frontend/src/components/Sidebar.tsx`**

```typescript
import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded px-3 py-2 ${isActive ? "bg-blue-100 text-blue-700" : "hover:bg-slate-100"}`;

export function Sidebar() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <aside className="flex h-screen w-56 flex-col border-r bg-white p-4">
      <div className="mb-4 text-lg font-bold">Mentor Eval</div>
      <nav className="flex flex-col gap-1">
        <NavLink to="/mentees" className={linkClass}>Mentees</NavLink>
        {user.role === "mentor" && (
          <NavLink to="/my-shifts" className={linkClass}>My shifts</NavLink>
        )}
        {user.role === "admin" && (
          <>
            <NavLink to="/admin/properties" className={linkClass}>Properties</NavLink>
            <NavLink to="/admin/topics" className={linkClass}>Topics</NavLink>
            <NavLink to="/admin/users" className={linkClass}>Users</NavLink>
          </>
        )}
      </nav>
      <div className="mt-auto">
        <div className="mb-2 text-sm text-slate-600">{user.full_name}</div>
        <button
          onClick={logout}
          className="w-full rounded border px-3 py-2 text-sm hover:bg-slate-50"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 3: Create `frontend/src/components/Layout.tsx`**

```typescript
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";

export function Layout() {
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
```

- [ ] **Step 4: Create `frontend/src/components/RequireAuth.tsx`**

```typescript
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function RequireAuth({
  children,
  role,
}: {
  children: JSX.Element;
  role?: "admin" | "mentor";
}) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/mentees" replace />;
  return children;
}
```

- [ ] **Step 5: Update `frontend/src/App.tsx`** with routes

```typescript
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { Layout } from "./components/Layout";
import { RequireAuth } from "./components/RequireAuth";
import { LoginPage } from "./pages/LoginPage";

function Placeholder({ name }: { name: string }) {
  return <h1 className="text-xl font-bold">{name}</h1>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuth>
                <Layout />
              </RequireAuth>
            }
          >
            <Route index element={<Navigate to="/mentees" replace />} />
            <Route path="/mentees" element={<Placeholder name="Mentees" />} />
            <Route path="/my-shifts" element={<Placeholder name="My shifts" />} />
            <Route
              path="/admin/properties"
              element={
                <RequireAuth role="admin">
                  <Placeholder name="Properties" />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/topics"
              element={
                <RequireAuth role="admin">
                  <Placeholder name="Topics" />
                </RequireAuth>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RequireAuth role="admin">
                  <Placeholder name="Users" />
                </RequireAuth>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
```

- [ ] **Step 6: Smoke test**

Run dev server, log in, verify sidebar and routing work.

- [ ] **Step 7: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add layout, sidebar, route protection"
```

---

## Task 27: Mentees Cards view

**Files:**
- Create: `frontend/src/pages/MenteesPage.tsx`, `frontend/src/views/MenteesCardsView.tsx`, `frontend/src/types.ts`
- Modify: `frontend/src/App.tsx` (replace placeholder)

- [ ] **Step 1: Create `frontend/src/types.ts`**

```typescript
export type Property = { id: number; name: string; is_active: boolean };

export type Mentee = {
  id: number;
  full_name: string;
  email: string;
  avatar_url: string | null;
  mentoring_start_date: string;
  property: Property;
};

export type ShiftStatus = "none" | "draft" | "submitted" | "locked";

export type Shift = {
  id: number;
  mentee_id: number;
  day_number: number;
  shift_date: string;
  mentor_id: number;
};

export type Scorecard = {
  id: number;
  shift_id: number;
  status: "draft" | "submitted" | "locked";
  submitted_at: string | null;
  locked_at: string | null;
  strengths: string | null;
  areas_for_improvement: string | null;
  criteria: { criterion_key: string; score: number | null; comment: string | null }[];
  updated_at: string;
};
```

- [ ] **Step 2: Create `frontend/src/views/MenteesCardsView.tsx`**

```typescript
import { Link } from "react-router-dom";
import type { Mentee, Shift, Scorecard } from "../types";

type MenteeCardData = {
  mentee: Mentee;
  shifts: Shift[];
  scorecards: Record<number, Scorecard | undefined>;
};

const dayPillColor = (status: string | undefined) => {
  switch (status) {
    case "draft":
      return "bg-yellow-200";
    case "submitted":
      return "bg-blue-200";
    case "locked":
      return "bg-green-200";
    default:
      return "bg-slate-200";
  }
};

export function MenteesCardsView({ data }: { data: MenteeCardData[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.map(({ mentee, shifts, scorecards }) => (
        <Link
          key={mentee.id}
          to={`/mentees/${mentee.id}`}
          className="rounded-lg bg-white p-4 shadow transition hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            {mentee.avatar_url ? (
              <img
                src={mentee.avatar_url}
                alt={mentee.full_name}
                className="h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 font-semibold">
                {mentee.full_name[0]}
              </div>
            )}
            <div>
              <div className="font-semibold">{mentee.full_name}</div>
              <div className="text-sm text-slate-600">{mentee.property.name}</div>
            </div>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            Started {mentee.mentoring_start_date}
          </div>
          <div className="mt-3 flex gap-2">
            {[1, 2, 3].map((day) => {
              const shift = shifts.find((s) => s.day_number === day);
              const status = shift ? scorecards[shift.id]?.status ?? "none" : "none";
              return (
                <span
                  key={day}
                  className={`rounded px-2 py-1 text-xs font-medium ${dayPillColor(status)}`}
                >
                  Day {day}
                </span>
              );
            })}
          </div>
        </Link>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create `frontend/src/pages/MenteesPage.tsx`**

```typescript
import { useEffect, useState } from "react";
import { api } from "../api";
import type { Mentee, Scorecard, Shift } from "../types";
import { MenteesCardsView } from "../views/MenteesCardsView";

type View = "cards" | "detail";

type CardData = {
  mentee: Mentee;
  shifts: Shift[];
  scorecards: Record<number, Scorecard | undefined>;
};

export function MenteesPage() {
  const [view, setView] = useState<View>("cards");
  const [data, setData] = useState<CardData[] | null>(null);

  useEffect(() => {
    (async () => {
      const mentees = await api<{ items: Mentee[] }>("/mentees");
      const allShifts = await api<{ items: Shift[] }>("/shifts");
      const cardData: CardData[] = await Promise.all(
        mentees.items.map(async (m) => {
          const shifts = allShifts.items.filter((s) => s.mentee_id === m.id);
          const scorecards: Record<number, Scorecard | undefined> = {};
          for (const s of shifts) {
            try {
              scorecards[s.id] = await api<Scorecard>(`/scorecards/by-shift/${s.id}`);
            } catch {
              scorecards[s.id] = undefined;
            }
          }
          return { mentee: m, shifts, scorecards };
        })
      );
      setData(cardData);
    })();
  }, []);

  if (!data) return <div>Loading…</div>;

  return (
    <div>
      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setView("cards")}
          className={`rounded border px-3 py-1 ${view === "cards" ? "bg-blue-600 text-white" : ""}`}
        >
          Cards
        </button>
        <button
          onClick={() => setView("detail")}
          className={`rounded border px-3 py-1 ${view === "detail" ? "bg-blue-600 text-white" : ""}`}
        >
          Detail
        </button>
      </div>
      {view === "cards" && <MenteesCardsView data={data} />}
      {view === "detail" && <div>Detail view (Task 28)</div>}
    </div>
  );
}
```

- [ ] **Step 4: Wire route in `frontend/src/App.tsx`** (replace `<Placeholder name="Mentees" />` with `<MenteesPage />`)

- [ ] **Step 5: Smoke test**

Verify cards render with day pills.

- [ ] **Step 6: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add mentees cards view"
```

---

## Task 28: Mentees Detail view

**Files:**
- Create: `frontend/src/views/MenteesDetailView.tsx`, `frontend/src/pages/MenteeDetailPage.tsx`
- Modify: `frontend/src/pages/MenteesPage.tsx`, `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/views/MenteesDetailView.tsx`**

```typescript
import { useState } from "react";
import { Link } from "react-router-dom";
import type { Mentee } from "../types";

export function MenteesDetailView({
  mentees,
  selectedId,
}: {
  mentees: Mentee[];
  selectedId?: number;
}) {
  const [search, setSearch] = useState("");
  const filtered = mentees.filter((m) =>
    m.full_name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div className="grid grid-cols-[280px_1fr] gap-4 rounded-lg bg-white shadow">
      <aside className="border-r p-4">
        <input
          className="mb-3 w-full rounded border px-3 py-2"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <ul className="space-y-1">
          {filtered.map((m) => (
            <li key={m.id}>
              <Link
                to={`/mentees/${m.id}`}
                className={`block rounded px-3 py-2 ${
                  m.id === selectedId ? "bg-blue-100" : "hover:bg-slate-100"
                }`}
              >
                <div className="font-medium">{m.full_name}</div>
                <div className="text-xs text-slate-600">{m.property.name}</div>
              </Link>
            </li>
          ))}
        </ul>
      </aside>
      <section className="p-6">
        {selectedId ? (
          <div>(Selected mentee {selectedId} — see MenteeDetailPage)</div>
        ) : (
          <div className="text-slate-500">Select a mentee to see details</div>
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Create `frontend/src/pages/MenteeDetailPage.tsx`**

```typescript
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import type { Mentee, Scorecard, Shift } from "../types";

const CRITERIA_LABELS: Record<string, string> = {
  tech_proficiency: "Tech Proficiency",
  tone_cascades: "Tone & Cascades",
  attention: "Attention",
  learning_curve: "Learning Curve",
  productivity_pace: "Productivity & Pace",
  discipline_engagement: "Discipline & Engagement",
};

export function MenteeDetailPage() {
  const { menteeId } = useParams<{ menteeId: string }>();
  const [mentee, setMentee] = useState<Mentee | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [scorecards, setScorecards] = useState<Record<number, Scorecard | undefined>>({});

  useEffect(() => {
    (async () => {
      const m = await api<Mentee>(`/mentees/${menteeId}`);
      setMentee(m);
      const s = await api<{ items: Shift[] }>(`/shifts?mentee_id=${menteeId}`);
      setShifts(s.items);
      const sc: Record<number, Scorecard | undefined> = {};
      for (const sh of s.items) {
        try {
          sc[sh.id] = await api<Scorecard>(`/scorecards/by-shift/${sh.id}`);
        } catch {
          sc[sh.id] = undefined;
        }
      }
      setScorecards(sc);
    })();
  }, [menteeId]);

  if (!mentee) return <div>Loading…</div>;

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <header className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {mentee.avatar_url && (
            <img
              src={mentee.avatar_url}
              alt={mentee.full_name}
              className="h-16 w-16 rounded-full"
            />
          )}
          <div>
            <h1 className="text-2xl font-bold">{mentee.full_name}</h1>
            <div className="text-slate-600">
              {mentee.property.name} · started {mentee.mentoring_start_date}
            </div>
          </div>
        </div>
        <button
          onClick={() => window.print()}
          className="rounded border px-3 py-2 hover:bg-slate-50"
        >
          Print report
        </button>
      </header>

      <div className="space-y-6">
        {[1, 2, 3].map((day) => {
          const shift = shifts.find((s) => s.day_number === day);
          const sc = shift ? scorecards[shift.id] : undefined;
          return (
            <section key={day} className="border-t pt-4">
              <h2 className="mb-2 text-lg font-semibold">
                Day {day}
                {shift && (
                  <span className="ml-2 text-sm text-slate-500">
                    {shift.shift_date} · status: {sc?.status ?? "no scorecard"}
                  </span>
                )}
              </h2>
              {sc ? (
                <div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-slate-600">
                        <th className="py-1">Criterion</th>
                        <th className="py-1">Score</th>
                        <th className="py-1">Comment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sc.criteria.map((c) => (
                        <tr key={c.criterion_key} className="border-t">
                          <td className="py-1">{CRITERIA_LABELS[c.criterion_key]}</td>
                          <td className="py-1">{c.score ?? "—"}</td>
                          <td className="py-1">{c.comment ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-3">
                    <div className="font-medium">Strengths</div>
                    <p className="whitespace-pre-wrap">{sc.strengths || "—"}</p>
                  </div>
                  <div className="mt-2">
                    <div className="font-medium">Areas for improvement</div>
                    <p className="whitespace-pre-wrap">
                      {sc.areas_for_improvement || "—"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-slate-500">No scorecard for this day</div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Wire route in `frontend/src/App.tsx`**

Add:
```typescript
import { MenteeDetailPage } from "./pages/MenteeDetailPage";
// inside Routes:
<Route path="/mentees/:menteeId" element={<MenteeDetailPage />} />
```

- [ ] **Step 4: Update `MenteesPage.tsx` Detail tab** to use `MenteesDetailView`

```typescript
{view === "detail" && (
  <MenteesDetailView mentees={data.map((d) => d.mentee)} />
)}
```

- [ ] **Step 5: Smoke test**

Click into a mentee, verify Day 1/2/3 sections render.

- [ ] **Step 6: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add mentee detail view with 3-day report"
```

---

## Task 29: Scorecard form page (autosave + submit)

**Files:**
- Create: `frontend/src/pages/ScorecardFormPage.tsx`, `frontend/src/hooks/useDebouncedCallback.ts`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/hooks/useDebouncedCallback.ts`**

```typescript
import { useEffect, useRef } from "react";

export function useDebouncedCallback<T extends (...args: never[]) => unknown>(
  fn: T,
  delay: number
): T {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }, []);
  return ((...args: never[]) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => fnRef.current(...args), delay);
  }) as T;
}
```

- [ ] **Step 2: Create `frontend/src/pages/ScorecardFormPage.tsx`**

```typescript
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useDebouncedCallback } from "../hooks/useDebouncedCallback";
import type { Scorecard } from "../types";

const CRITERIA: { key: string; label: string }[] = [
  { key: "tech_proficiency", label: "Tech Proficiency" },
  { key: "tone_cascades", label: "Tone & Cascades" },
  { key: "attention", label: "Attention" },
  { key: "learning_curve", label: "Learning Curve" },
  { key: "productivity_pace", label: "Productivity & Pace" },
  { key: "discipline_engagement", label: "Discipline & Engagement" },
];

type Topic = { id: number; label: string; day_number: number };
type TopicResponse = {
  id: number;
  topic_id: number;
  status: "covered" | "not_covered";
  reason: string | null;
};

export function ScorecardFormPage() {
  const { shiftId } = useParams<{ shiftId: string }>();
  const navigate = useNavigate();
  const [sc, setSc] = useState<Scorecard | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [responses, setResponses] = useState<Record<number, TopicResponse>>({});
  const [errors, setErrors] = useState<{ field: string; message: string }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await api<Scorecard>(`/scorecards/by-shift/${shiftId}`);
      setSc(s);
      const allShifts = await api<{ items: { id: number; day_number: number }[] }>(
        "/shifts"
      );
      const thisShift = allShifts.items.find((x) => x.id === Number(shiftId));
      if (thisShift) {
        const t = await api<{ items: Topic[] }>(
          `/topics?day_number=${thisShift.day_number}&active_only=true`
        );
        setTopics(t.items);
        const r = await api<{ items: TopicResponse[] }>(
          `/shifts/${shiftId}/topic-responses`
        );
        const map: Record<number, TopicResponse> = {};
        r.items.forEach((x) => (map[x.topic_id] = x));
        setResponses(map);
      }
    })();
  }, [shiftId]);

  const debouncedSave = useDebouncedCallback(async (patch: Partial<Scorecard>) => {
    setSaving(true);
    try {
      const updated = await api<Scorecard>(`/scorecards/by-shift/${shiftId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setSc(updated);
    } finally {
      setSaving(false);
    }
  }, 800);

  const updateField = (field: "strengths" | "areas_for_improvement", value: string) => {
    if (!sc) return;
    setSc({ ...sc, [field]: value });
    debouncedSave({ [field]: value } as Partial<Scorecard>);
  };

  const updateCriterion = (key: string, patch: { score?: number; comment?: string }) => {
    if (!sc) return;
    const updated = sc.criteria.map((c) =>
      c.criterion_key === key ? { ...c, ...patch } : c
    );
    setSc({ ...sc, criteria: updated });
    debouncedSave({
      criteria: [{ criterion_key: key, ...patch }],
    } as unknown as Partial<Scorecard>);
  };

  const upsertResponse = async (
    topicId: number,
    status: "covered" | "not_covered",
    reason?: string
  ) => {
    const r = await api<TopicResponse>(`/shifts/${shiftId}/topic-responses`, {
      method: "PUT",
      body: JSON.stringify({ topic_id: topicId, status, reason }),
    });
    setResponses({ ...responses, [topicId]: r });
  };

  const submit = async () => {
    setErrors([]);
    try {
      await api(`/scorecards/by-shift/${shiftId}/submit`, { method: "POST" });
      navigate(`/mentees`);
    } catch (e) {
      const detail = (e as { details?: { detail?: { errors?: { field: string; message: string }[] } } })
        .details?.detail;
      setErrors(detail?.errors ?? [{ field: "_", message: "Submission failed" }]);
    }
  };

  if (!sc) return <div>Loading…</div>;

  const isLocked = sc.status === "locked";

  return (
    <div className="max-w-3xl space-y-6 rounded-lg bg-white p-6 shadow">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Scorecard</h1>
        <div className="text-sm text-slate-500">
          {saving ? "Saving…" : `Status: ${sc.status}`}
        </div>
      </header>

      {isLocked && (
        <div className="rounded bg-amber-100 p-3 text-amber-800">
          This scorecard is locked.
        </div>
      )}

      <fieldset disabled={isLocked} className="space-y-4">
        {CRITERIA.map(({ key, label }) => {
          const c = sc.criteria.find((x) => x.criterion_key === key);
          return (
            <div key={key} className="border-t pt-3">
              <div className="mb-1 font-medium">{label}</div>
              <div className="flex items-center gap-2">
                <select
                  value={c?.score ?? ""}
                  onChange={(e) =>
                    updateCriterion(key, { score: Number(e.target.value) })
                  }
                  className="rounded border px-2 py-1"
                >
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <textarea
                  value={c?.comment ?? ""}
                  onChange={(e) => updateCriterion(key, { comment: e.target.value })}
                  className="min-h-[60px] flex-1 rounded border px-2 py-1"
                  placeholder="Comment (required)"
                />
              </div>
            </div>
          );
        })}

        <div className="border-t pt-3">
          <div className="mb-1 font-medium">Strengths</div>
          <textarea
            value={sc.strengths ?? ""}
            onChange={(e) => updateField("strengths", e.target.value)}
            className="min-h-[80px] w-full rounded border px-2 py-1"
          />
        </div>

        <div className="border-t pt-3">
          <div className="mb-1 font-medium">Areas for improvement</div>
          <textarea
            value={sc.areas_for_improvement ?? ""}
            onChange={(e) =>
              updateField("areas_for_improvement", e.target.value)
            }
            className="min-h-[80px] w-full rounded border px-2 py-1"
          />
        </div>

        <div className="border-t pt-3">
          <div className="mb-2 font-medium">Topics for this day</div>
          <div className="space-y-3">
            {topics.map((t) => {
              const r = responses[t.id];
              return (
                <div key={t.id} className="rounded border p-3">
                  <div className="font-medium">{t.label}</div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => upsertResponse(t.id, "covered")}
                      className={`rounded px-3 py-1 text-sm ${
                        r?.status === "covered" ? "bg-green-200" : "bg-slate-100"
                      }`}
                    >
                      Covered
                    </button>
                    <button
                      type="button"
                      onClick={() => upsertResponse(t.id, "not_covered")}
                      className={`rounded px-3 py-1 text-sm ${
                        r?.status === "not_covered" ? "bg-red-200" : "bg-slate-100"
                      }`}
                    >
                      Not covered
                    </button>
                  </div>
                  {r?.status === "not_covered" && (
                    <input
                      placeholder="Reason (optional)"
                      defaultValue={r.reason ?? ""}
                      onBlur={(e) =>
                        upsertResponse(t.id, "not_covered", e.target.value)
                      }
                      className="mt-2 w-full rounded border px-2 py-1 text-sm"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </fieldset>

      {errors.length > 0 && (
        <ul className="rounded bg-red-50 p-3 text-sm text-red-700">
          {errors.map((e, i) => (
            <li key={i}>
              {e.field}: {e.message}
            </li>
          ))}
        </ul>
      )}

      {sc.status === "draft" && (
        <button
          onClick={submit}
          className="rounded bg-blue-600 px-4 py-2 text-white"
        >
          Submit
        </button>
      )}
      {sc.status === "submitted" && sc.submitted_at && (
        <SubmittedBanner submittedAt={sc.submitted_at} />
      )}
    </div>
  );
}

function SubmittedBanner({ submittedAt }: { submittedAt: string }) {
  const submittedDate = new Date(submittedAt);
  const lockAt = new Date(submittedDate.getTime() + 24 * 3600_000);
  const hoursLeft = Math.max(0, Math.round((lockAt.getTime() - Date.now()) / 3600_000));
  return (
    <div className="rounded bg-blue-50 p-3 text-blue-800">
      Submitted. Editable until {lockAt.toLocaleString()} ({hoursLeft}h left).
    </div>
  );
}
```

- [ ] **Step 3: Wire route in `frontend/src/App.tsx`**

```typescript
import { ScorecardFormPage } from "./pages/ScorecardFormPage";
// inside Routes:
<Route path="/shifts/:shiftId/scorecard" element={<ScorecardFormPage />} />
```

- [ ] **Step 4: Smoke test**

Sign in as a mentor, navigate to a shift, fill the form, observe autosave indicator, submit.

- [ ] **Step 5: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add scorecard form with autosave and topic responses"
```

---

## Task 30: My shifts page

**Files:**
- Create: `frontend/src/pages/MyShiftsPage.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/pages/MyShiftsPage.tsx`**

```typescript
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";
import type { Mentee, Shift } from "../types";

type Row = { shift: Shift; mentee: Mentee };

export function MyShiftsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const shifts = await api<{ items: Shift[] }>(
        `/shifts?mentor_id=${user.id}`
      );
      const mentees = await api<{ items: Mentee[] }>(`/mentees`);
      const byId = new Map(mentees.items.map((m) => [m.id, m]));
      setRows(
        shifts.items
          .map((s) => ({ shift: s, mentee: byId.get(s.mentee_id)! }))
          .filter((r) => r.mentee)
      );
    })();
  }, [user]);

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">My shifts</h1>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-600">
            <th className="py-2">Date</th>
            <th className="py-2">Day</th>
            <th className="py-2">Mentee</th>
            <th className="py-2">Property</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ shift, mentee }) => (
            <tr key={shift.id} className="border-t">
              <td className="py-2">{shift.shift_date}</td>
              <td className="py-2">Day {shift.day_number}</td>
              <td className="py-2">{mentee.full_name}</td>
              <td className="py-2">{mentee.property.name}</td>
              <td className="py-2">
                <Link
                  to={`/shifts/${shift.id}/scorecard`}
                  className="text-blue-600 hover:underline"
                >
                  Open scorecard
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: Wire route** (replace `<Placeholder name="My shifts" />` with `<MyShiftsPage />`)

- [ ] **Step 3: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add my shifts page"
```

---

## Task 31: Print stylesheet

**Files:**
- Modify: `frontend/src/index.css`

- [ ] **Step 1: Append print rules to `frontend/src/index.css`**

```css
@media print {
  aside,
  nav,
  button {
    display: none !important;
  }
  main {
    padding: 0 !important;
  }
  body {
    background: white !important;
  }
}
```

- [ ] **Step 2: Smoke test**

Open a mentee detail page, click Print, verify sidebar/buttons are hidden in print preview.

- [ ] **Step 3: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add print stylesheet for report view"
```

---

## Task 32: Properties admin page

**Files:**
- Create: `frontend/src/pages/PropertiesAdminPage.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/pages/PropertiesAdminPage.tsx`**

```typescript
import { useEffect, useState } from "react";
import { api } from "../api";
import type { Property } from "../types";

export function PropertiesAdminPage() {
  const [items, setItems] = useState<Property[]>([]);
  const [name, setName] = useState("");

  const load = async () => {
    const r = await api<{ items: Property[] }>("/properties");
    setItems(r.items);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api("/properties", { method: "POST", body: JSON.stringify({ name }) });
    setName("");
    await load();
  };

  const toggle = async (p: Property) => {
    await api(`/properties/${p.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !p.is_active }),
    });
    await load();
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">Properties</h1>
      <form onSubmit={create} className="mb-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New property name"
          className="flex-1 rounded border px-3 py-2"
        />
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Add</button>
      </form>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-600">
            <th className="py-2">Name</th>
            <th className="py-2">Active</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id} className="border-t">
              <td className="py-2">{p.name}</td>
              <td className="py-2">{p.is_active ? "Yes" : "No"}</td>
              <td className="py-2">
                <button
                  onClick={() => toggle(p)}
                  className="text-blue-600 hover:underline"
                >
                  {p.is_active ? "Deactivate" : "Activate"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: Wire route in `frontend/src/App.tsx`**

- [ ] **Step 3: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add properties admin page"
```

---

## Task 33: Topics admin page

**Files:**
- Create: `frontend/src/pages/TopicsAdminPage.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/pages/TopicsAdminPage.tsx`**

```typescript
import { useEffect, useState } from "react";
import { api } from "../api";

type Topic = {
  id: number;
  day_number: number;
  label: string;
  display_order: number;
  is_active: boolean;
};

export function TopicsAdminPage() {
  const [day, setDay] = useState<1 | 2 | 3>(1);
  const [items, setItems] = useState<Topic[]>([]);
  const [label, setLabel] = useState("");

  const load = async () => {
    const r = await api<{ items: Topic[] }>(`/topics?day_number=${day}`);
    setItems(r.items);
  };

  useEffect(() => {
    load();
  }, [day]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    const order = items.length + 1;
    await api("/topics", {
      method: "POST",
      body: JSON.stringify({ day_number: day, label, display_order: order }),
    });
    setLabel("");
    await load();
  };

  const update = async (t: Topic, patch: Partial<Topic>) => {
    await api(`/topics/${t.id}`, { method: "PATCH", body: JSON.stringify(patch) });
    await load();
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">Topics</h1>
      <div className="mb-4 flex gap-2">
        {[1, 2, 3].map((d) => (
          <button
            key={d}
            onClick={() => setDay(d as 1 | 2 | 3)}
            className={`rounded border px-3 py-1 ${day === d ? "bg-blue-600 text-white" : ""}`}
          >
            Day {d}
          </button>
        ))}
      </div>
      <form onSubmit={create} className="mb-4 flex gap-2">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder={`New Day ${day} topic`}
          className="flex-1 rounded border px-3 py-2"
        />
        <button className="rounded bg-blue-600 px-4 py-2 text-white">Add</button>
      </form>
      <ul className="space-y-2">
        {items.map((t) => (
          <li key={t.id} className="flex items-center gap-2 border-b py-2">
            <span className="w-8 text-slate-500">#{t.display_order}</span>
            <input
              defaultValue={t.label}
              onBlur={(e) => {
                if (e.target.value !== t.label) update(t, { label: e.target.value });
              }}
              className="flex-1 rounded border px-2 py-1"
            />
            <button
              onClick={() => update(t, { is_active: !t.is_active })}
              className="text-sm text-blue-600 hover:underline"
            >
              {t.is_active ? "Deactivate" : "Activate"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 2: Wire route**

- [ ] **Step 3: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add topics admin page with day tabs"
```

---

## Task 34: Users admin page

**Files:**
- Create: `frontend/src/pages/UsersAdminPage.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/pages/UsersAdminPage.tsx`**

```typescript
import { useEffect, useState } from "react";
import { api } from "../api";

type AdminUser = {
  id: number;
  email: string;
  full_name: string;
  role: "mentor" | "admin";
  is_active: boolean;
};

export function UsersAdminPage() {
  const [items, setItems] = useState<AdminUser[]>([]);
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    role: "mentor" as "mentor" | "admin",
  });

  const load = async () => {
    const r = await api<{ items: AdminUser[] }>("/users");
    setItems(r.items);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/users", { method: "POST", body: JSON.stringify(form) });
    setForm({ email: "", password: "", full_name: "", role: "mentor" });
    await load();
  };

  const toggle = async (u: AdminUser) => {
    await api(`/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !u.is_active }),
    });
    await load();
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-xl font-bold">Users</h1>
      <form onSubmit={create} className="mb-6 grid grid-cols-2 gap-2">
        <input
          placeholder="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="rounded border px-3 py-2"
        />
        <input
          placeholder="Password"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="rounded border px-3 py-2"
        />
        <input
          placeholder="Full name"
          required
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          className="rounded border px-3 py-2"
        />
        <select
          value={form.role}
          onChange={(e) =>
            setForm({ ...form, role: e.target.value as "mentor" | "admin" })
          }
          className="rounded border px-3 py-2"
        >
          <option value="mentor">Mentor</option>
          <option value="admin">Admin</option>
        </select>
        <button className="col-span-2 rounded bg-blue-600 px-4 py-2 text-white">
          Create user
        </button>
      </form>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-600">
            <th className="py-2">Email</th>
            <th className="py-2">Name</th>
            <th className="py-2">Role</th>
            <th className="py-2">Active</th>
            <th className="py-2"></th>
          </tr>
        </thead>
        <tbody>
          {items.map((u) => (
            <tr key={u.id} className="border-t">
              <td className="py-2">{u.email}</td>
              <td className="py-2">{u.full_name}</td>
              <td className="py-2">{u.role}</td>
              <td className="py-2">{u.is_active ? "Yes" : "No"}</td>
              <td className="py-2">
                <button onClick={() => toggle(u)} className="text-blue-600 hover:underline">
                  {u.is_active ? "Deactivate" : "Activate"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: Wire route**

- [ ] **Step 3: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add users admin page"
```

---

## Task 35: Mentees admin page (create + assign shifts)

**Files:**
- Create: `frontend/src/pages/MenteesAdminPage.tsx`
- Modify: `frontend/src/components/Sidebar.tsx`, `frontend/src/App.tsx`

- [ ] **Step 1: Create `frontend/src/pages/MenteesAdminPage.tsx`**

```typescript
import { useEffect, useState } from "react";
import { api } from "../api";
import type { Mentee, Property, Shift } from "../types";

type AdminUser = { id: number; full_name: string; role: "mentor" | "admin" };

export function MenteesAdminPage() {
  const [mentees, setMentees] = useState<Mentee[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [mentors, setMentors] = useState<AdminUser[]>([]);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    mentoring_start_date: "",
    property_id: 0,
  });
  const [shiftForm, setShiftForm] = useState({
    mentee_id: 0,
    day_number: 1,
    shift_date: "",
    mentor_id: 0,
  });

  const load = async () => {
    const m = await api<{ items: Mentee[] }>("/mentees");
    const p = await api<{ items: Property[] }>("/properties");
    const u = await api<{ items: AdminUser[] }>("/users");
    setMentees(m.items);
    setProperties(p.items.filter((x) => x.is_active));
    setMentors(u.items.filter((x) => x.role === "mentor"));
  };

  useEffect(() => {
    load();
  }, []);

  const createMentee = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/mentees", { method: "POST", body: JSON.stringify(form) });
    setForm({ full_name: "", email: "", mentoring_start_date: "", property_id: 0 });
    await load();
  };

  const createShift = async (e: React.FormEvent) => {
    e.preventDefault();
    await api("/shifts", { method: "POST", body: JSON.stringify(shiftForm) });
    setShiftForm({ ...shiftForm, shift_date: "" });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold">Add mentee</h2>
        <form onSubmit={createMentee} className="grid grid-cols-2 gap-2">
          <input
            placeholder="Full name"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="rounded border px-3 py-2"
          />
          <input
            placeholder="Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded border px-3 py-2"
          />
          <input
            type="date"
            required
            value={form.mentoring_start_date}
            onChange={(e) => setForm({ ...form, mentoring_start_date: e.target.value })}
            className="rounded border px-3 py-2"
          />
          <select
            required
            value={form.property_id}
            onChange={(e) => setForm({ ...form, property_id: Number(e.target.value) })}
            className="rounded border px-3 py-2"
          >
            <option value="">Property…</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button className="col-span-2 rounded bg-blue-600 px-4 py-2 text-white">
            Add mentee
          </button>
        </form>
      </section>

      <section className="rounded-lg bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-bold">Assign shift</h2>
        <form onSubmit={createShift} className="grid grid-cols-4 gap-2">
          <select
            required
            value={shiftForm.mentee_id}
            onChange={(e) =>
              setShiftForm({ ...shiftForm, mentee_id: Number(e.target.value) })
            }
            className="rounded border px-3 py-2"
          >
            <option value="">Mentee…</option>
            {mentees.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </select>
          <select
            value={shiftForm.day_number}
            onChange={(e) =>
              setShiftForm({ ...shiftForm, day_number: Number(e.target.value) })
            }
            className="rounded border px-3 py-2"
          >
            <option value={1}>Day 1</option>
            <option value={2}>Day 2</option>
            <option value={3}>Day 3</option>
          </select>
          <input
            type="date"
            required
            value={shiftForm.shift_date}
            onChange={(e) => setShiftForm({ ...shiftForm, shift_date: e.target.value })}
            className="rounded border px-3 py-2"
          />
          <select
            required
            value={shiftForm.mentor_id}
            onChange={(e) =>
              setShiftForm({ ...shiftForm, mentor_id: Number(e.target.value) })
            }
            className="rounded border px-3 py-2"
          >
            <option value="">Mentor…</option>
            {mentors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </select>
          <button className="col-span-4 rounded bg-blue-600 px-4 py-2 text-white">
            Create shift
          </button>
        </form>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Add Sidebar link in `frontend/src/components/Sidebar.tsx`** (admin only)

```typescript
{user.role === "admin" && (
  <NavLink to="/admin/mentees" className={linkClass}>Manage mentees</NavLink>
)}
```

- [ ] **Step 3: Wire route in `frontend/src/App.tsx`**

```typescript
<Route
  path="/admin/mentees"
  element={
    <RequireAuth role="admin">
      <MenteesAdminPage />
    </RequireAuth>
  }
/>
```

- [ ] **Step 4: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add mentees admin with shift assignment"
```

---

## Task 36: Notifications bell (admin only)

**Files:**
- Create: `frontend/src/components/NotificationsBell.tsx`
- Modify: `frontend/src/components/Layout.tsx`

- [ ] **Step 1: Create `frontend/src/components/NotificationsBell.tsx`**

```typescript
import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth/AuthContext";

type Notif = {
  id: number;
  type: string;
  payload_json: { shift_date?: string; shift_count?: number };
  read_at: string | null;
  created_at: string;
};

export function NotificationsBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);

  const load = async () => {
    if (user?.role !== "admin") return;
    const r = await api<{ items: Notif[] }>("/notifications");
    setItems(r.items);
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [user]);

  if (user?.role !== "admin") return null;

  const unread = items.filter((n) => !n.read_at).length;

  const markRead = async (id: number) => {
    await api(`/notifications/${id}/read`, { method: "POST" });
    await load();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded border px-3 py-2 hover:bg-slate-50"
      >
        🔔
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 py-0.5 text-xs text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-10 w-80 rounded-lg bg-white p-2 shadow-lg">
          {items.length === 0 && <div className="p-3 text-slate-500">No notifications</div>}
          {items.map((n) => (
            <div
              key={n.id}
              className={`mb-1 cursor-pointer rounded p-2 text-sm ${
                n.read_at ? "bg-slate-50" : "bg-blue-50"
              }`}
              onClick={() => markRead(n.id)}
            >
              All scorecards submitted for {n.payload_json.shift_date}
              <div className="text-xs text-slate-500">
                {new Date(n.created_at).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Update `frontend/src/components/Layout.tsx`**

```typescript
import { Outlet } from "react-router-dom";
import { NotificationsBell } from "./NotificationsBell";
import { Sidebar } from "./Sidebar";

export function Layout() {
  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 overflow-auto p-6">
        <div className="mb-4 flex justify-end">
          <NotificationsBell />
        </div>
        <Outlet />
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend && git commit -m "feat(frontend): add notifications bell for admins"
```

---

## Task 37: Production Dockerfile (combined backend + frontend)

**Files:**
- Create: `Dockerfile`, `.dockerignore`

- [ ] **Step 1: Create `.dockerignore`**

```
node_modules
.venv
__pycache__
.pytest_cache
frontend/dist
backend/.venv
.env
.git
docs
```

- [ ] **Step 2: Create `Dockerfile`**

```dockerfile
# ---------- Frontend build ----------
FROM node:20-alpine AS frontend
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- Backend ----------
FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc && rm -rf /var/lib/apt/lists/*
COPY backend/pyproject.toml ./
RUN pip install --no-cache-dir -e .
COPY backend/ ./
COPY --from=frontend /app/dist ./static
ENV STATIC_DIR=/app/static
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

- [ ] **Step 3: Update `backend/app/main.py` to serve static files in production**

Append after `init_db(app)`:
```python
import os
from pathlib import Path

from fastapi.staticfiles import StaticFiles

static_dir = os.getenv("STATIC_DIR")
if static_dir and Path(static_dir).is_dir():
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
```

- [ ] **Step 4: Build and run smoke test**

Run:
```bash
docker build -t mentors-app .
docker run --rm -p 8000:8000 -e DATABASE_URL=postgres://mentors:mentors@host.docker.internal:5432/mentors mentors-app
```
Expected: container starts, http://localhost:8000 serves the React app.

- [ ] **Step 5: Commit**

```bash
git add Dockerfile .dockerignore backend && git commit -m "feat: add production Dockerfile serving combined app"
```

---

## Task 38: Seed script and README

**Files:**
- Create: `backend/scripts/__init__.py`, `backend/scripts/seed_admin.py`, `README.md`

- [ ] **Step 1: Create `backend/scripts/__init__.py`** (empty)

- [ ] **Step 2: Create `backend/scripts/seed_admin.py`**

```python
import asyncio
import os
import sys

from tortoise import Tortoise

from app.auth.security import hash_password
from app.config import get_settings
from app.db import MODEL_MODULES
from app.models.user import User, UserRole


async def main():
    email = os.environ.get("ADMIN_EMAIL")
    password = os.environ.get("ADMIN_PASSWORD")
    if not email or not password:
        print("Usage: ADMIN_EMAIL=x@y.com ADMIN_PASSWORD=secret python -m scripts.seed_admin")
        sys.exit(1)
    await Tortoise.init(db_url=get_settings().database_url, modules={"models": MODEL_MODULES})
    if await User.exists(email=email):
        print(f"Admin {email} already exists")
    else:
        await User.create(
            email=email,
            password_hash=hash_password(password),
            full_name="Admin",
            role=UserRole.ADMIN,
        )
        print(f"Created admin {email}")
    await Tortoise.close_connections()


if __name__ == "__main__":
    asyncio.run(main())
```

- [ ] **Step 3: Create `README.md`**

```markdown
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
```

- [ ] **Step 4: Commit**

```bash
git add backend/scripts README.md && git commit -m "docs: add README and admin seed script"
```

---

## Self-Review Checklist

After implementing all tasks:

1. **Spec coverage:** every section of the design spec maps to at least one task above. Cross-reference:
   - §3 Architecture → Tasks 0, 1, 2, 24, 37
   - §4 Data Model → Tasks 3–9
   - §5 Roles & Permissions → Tasks 10, 11, 13–17 (admin/mentor gating in routers)
   - §6 Workflows → Tasks 13–20, 25–30, 35
   - §7 Submission Validation → Tasks 18, 19
   - §8 UI Views → Tasks 24–36
   - §9 Background Jobs → Task 21
   - §10 Notification Trigger → Tasks 19 (sync), 21 (periodic), 22 (logic)
   - §11 Edge Cases → covered in tests across Tasks 11, 16, 19, 21
   - §12 Testing → tests included throughout
2. **Run full backend suite:** `cd backend && pytest -v` — all green.
3. **Run frontend tests:** `cd frontend && npm test` — all green.
4. **Manual smoke walkthrough:** seed admin → log in → create property → create topics for Day 1/2/3 → create mentor user → create mentee → assign 3 shifts → log out → log in as mentor → fill scorecard → submit → log back in as admin → see notification.
