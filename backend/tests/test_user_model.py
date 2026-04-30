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
