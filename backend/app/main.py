import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.auth.routes import router as auth_router
from app.config import get_settings
from app.db import init_db
from app.jobs.scheduler import start_scheduler, stop_scheduler
from app.routers.mentees import router as mentees_router
from app.routers.notifications import router as notifications_router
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
    app.include_router(notifications_router)

    @app.get("/api/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    static_dir = os.getenv("STATIC_DIR")
    if static_dir and Path(static_dir).is_dir():
        app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")

    return app


app = create_app()
