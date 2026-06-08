from tortoise import Tortoise
from tortoise.contrib.fastapi import register_tortoise

from app.core.config import get_settings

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
