from datetime import date, datetime, timezone

import pytest
from tortoise.exceptions import IntegrityError

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.shift import Shift
from app.models.topic import Topic, TopicResponse, TopicResponseStatus
from app.models.user import User, UserRole


async def test_create_topic():
    t = await Topic.create(day_number=1, label="Refund flow", display_order=1)
    assert t.is_active is True


async def test_topic_response_status():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="M", email="m@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="m@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    topic = await Topic.create(day_number=1, label="X", display_order=1)
    resp = await TopicResponse.create(
        shift=shift,
        topic=topic,
        status=TopicResponseStatus.NOT_COVERED,
        reason="ran out of time",
        responded_by=mentor,
        responded_at=datetime.now(timezone.utc),
    )
    assert resp.status == TopicResponseStatus.NOT_COVERED


async def test_one_response_per_shift_topic():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="M", email="m@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="m@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    topic = await Topic.create(day_number=1, label="X", display_order=1)
    await TopicResponse.create(
        shift=shift,
        topic=topic,
        status=TopicResponseStatus.COVERED,
        responded_by=mentor,
        responded_at=datetime.now(timezone.utc),
    )
    with pytest.raises(IntegrityError):
        await TopicResponse.create(
            shift=shift,
            topic=topic,
            status=TopicResponseStatus.COVERED,
            responded_by=mentor,
            responded_at=datetime.now(timezone.utc),
        )
