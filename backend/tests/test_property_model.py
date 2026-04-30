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
