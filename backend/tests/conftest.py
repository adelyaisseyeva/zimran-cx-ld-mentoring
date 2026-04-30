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
