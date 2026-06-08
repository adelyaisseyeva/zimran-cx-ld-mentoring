import asyncio
import os
import sys

from tortoise import Tortoise

from app.core.security import hash_password
from app.core.config import get_settings
from app.core.db import MODEL_MODULES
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
