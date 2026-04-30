from datetime import date

import pytest
from tortoise.exceptions import IntegrityError

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.shift import Shift
from app.models.user import User, UserRole


async def _make_mentee_and_mentor():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="M", email="m@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="mentor@x.com", password_hash="x", full_name="Mentor", role=UserRole.MENTOR
    )
    return mentee, mentor


async def test_create_shift():
    mentee, mentor = await _make_mentee_and_mentor()
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    assert shift.id is not None
    assert shift.day_number == 1


async def test_one_shift_per_mentee_day():
    mentee, mentor = await _make_mentee_and_mentor()
    await Shift.create(mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor)
    with pytest.raises(IntegrityError):
        await Shift.create(mentee=mentee, day_number=1, shift_date=date(2026, 5, 2), mentor=mentor)
