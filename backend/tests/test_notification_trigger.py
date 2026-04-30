from datetime import date

from app.models.mentee import Mentee
from app.models.notification import Notification, NotificationType
from app.models.property import Property
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.shift import Shift
from app.models.user import User, UserRole
from app.services.notification_trigger import (
    maybe_notify_day_complete,
    scan_recent_dates_for_completion,
)


async def _shift_with_scorecard(status, day_number, shift_date, prefix):
    mentor = await User.create(
        email=f"m_{prefix}@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    prop = await Property.create(name=f"P{prefix}")
    mentee = await Mentee.create(
        full_name="N", email=f"n{prefix}@x.com", mentoring_start_date=shift_date, property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=day_number, shift_date=shift_date, mentor=mentor
    )
    sc = await Scorecard.create(shift=shift, created_by=mentor)
    sc.status = status
    await sc.save()
    return shift


async def test_no_notification_when_drafts_exist():
    d = date(2026, 5, 1)
    await User.create(email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN)
    await _shift_with_scorecard(ScorecardStatus.SUBMITTED, 1, d, "a")
    await _shift_with_scorecard(ScorecardStatus.DRAFT, 1, d, "b")
    fired = await maybe_notify_day_complete(d)
    assert fired is False
    assert await Notification.all().count() == 0


async def test_notification_fires_for_admin_when_all_submitted():
    d = date(2026, 5, 1)
    admin = await User.create(
        email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN
    )
    await _shift_with_scorecard(ScorecardStatus.SUBMITTED, 1, d, "a")
    await _shift_with_scorecard(ScorecardStatus.LOCKED, 1, d, "b")
    fired = await maybe_notify_day_complete(d)
    assert fired is True
    n = await Notification.get(user=admin)
    assert n.type == NotificationType.DAY_ALL_SUBMITTED
    assert n.payload_json["shift_date"] == "2026-05-01"
    assert n.payload_json["shift_count"] == 2


async def test_notification_idempotent():
    d = date(2026, 5, 1)
    await User.create(email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN)
    await _shift_with_scorecard(ScorecardStatus.SUBMITTED, 1, d, "a")
    await maybe_notify_day_complete(d)
    fired_again = await maybe_notify_day_complete(d)
    assert fired_again is False
    assert await Notification.all().count() == 1


async def test_periodic_scan():
    d = date(2026, 5, 1)
    await User.create(email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN)
    await _shift_with_scorecard(ScorecardStatus.SUBMITTED, 1, d, "a")
    fired = await scan_recent_dates_for_completion(days_back=3650)
    assert fired == 1
