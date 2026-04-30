from datetime import date

from app.models.mentee import Mentee
from app.models.property import Property


async def test_create_mentee_with_property():
    prop = await Property.create(name="Property A")
    mentee = await Mentee.create(
        full_name="New CX Agent",
        email="newbie@example.com",
        mentoring_start_date=date(2026, 5, 1),
        property=prop,
    )
    assert mentee.id is not None
    assert mentee.deleted_at is None
    assert (await mentee.property).name == "Property A"
