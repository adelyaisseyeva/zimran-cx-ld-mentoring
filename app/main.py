import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.api.v1.auth import router as auth_router
from app.core.config import get_settings
from app.core.db import init_db
from app.jobs.scheduler import start_scheduler, stop_scheduler
from app.api.v1.mentees import router as mentees_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.properties import router as properties_router
from app.api.v1.scorecards import router as scorecards_router
from app.api.v1.shifts import router as shifts_router
from app.api.v1.topic_responses import router as topic_responses_router
from app.api.v1.topics import router as topics_router
from app.api.v1.users import router as users_router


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
    app.include_router(notifications_router)

    # /health is the labs k8s liveness/readiness probe path; /api/health is
    # kept for the existing frontend and tests.
    @app.get("/health")
    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    static_dir = os.getenv("STATIC_DIR")
    if static_dir and Path(static_dir).is_dir():
        app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")

    return app


app = create_app()
