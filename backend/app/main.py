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
