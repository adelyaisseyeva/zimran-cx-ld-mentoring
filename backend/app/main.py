from fastapi import FastAPI

from app.auth.routes import router as auth_router
from app.db import init_db
from app.routers.mentees import router as mentees_router
from app.routers.properties import router as properties_router
from app.routers.scorecards import router as scorecards_router
from app.routers.shifts import router as shifts_router
from app.routers.topic_responses import router as topic_responses_router
from app.routers.topics import router as topics_router
from app.routers.users import router as users_router


def create_app() -> FastAPI:
    app = FastAPI(title="Mentor Evaluation API")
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
