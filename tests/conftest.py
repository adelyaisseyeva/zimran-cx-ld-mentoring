import os

os.environ["ENVIRONMENT"] = "test"

import pytest
from httpx import ASGITransport, AsyncClient
from tortoise import Tortoise, connections

from app.core.db import close_test_db, init_test_db
from app.main import create_app

TEST_DB_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgres://mentors:mentors@localhost:5432/mentors_test",
)


@pytest.fixture(autouse=True)
async def db():
    await init_test_db(TEST_DB_URL)
    yield
    # Truncate all tables between tests for isolation
    conn = connections.get("default")
    tables = [
        model._meta.db_table
        for app in Tortoise.apps.values()
        for model in app.values()
    ]
    if tables:
        quoted = ", ".join(f'"{t}"' for t in tables)
        await conn.execute_script(f"TRUNCATE TABLE {quoted} RESTART IDENTITY CASCADE;")
    await close_test_db()


@pytest.fixture
async def client(db):
    app = create_app()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
