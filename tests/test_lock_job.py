from datetime import datetime, timedelta, timezone

from app.jobs.scheduler import lock_expired_scorecards
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.user import User, UserRole


async def _scorecard_submitted_hours_ago(hours: int) -> Scorecard:
    from datetime import date
    from app.models.mentee import Mentee
    from app.models.property import Property
    from app.models.shift import Shift

    mentor = await User.create(
        email=f"m{hours}@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    prop = await Property.create(name=f"P{hours}")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    sc = await Scorecard.create(shift=shift, created_by=mentor)
    sc.status = ScorecardStatus.SUBMITTED
    sc.submitted_at = datetime.now(timezone.utc) - timedelta(hours=hours)
    await sc.save()
    return sc


async def test_locks_scorecards_older_than_24h():
    sc = await _scorecard_submitted_hours_ago(25)
    await lock_expired_scorecards()
    sc = await Scorecard.get(id=sc.id)
    assert sc.status == ScorecardStatus.LOCKED
    assert sc.locked_at is not None


async def test_does_not_lock_recent_submissions():
    sc = await _scorecard_submitted_hours_ago(5)
    await lock_expired_scorecards()
    sc = await Scorecard.get(id=sc.id)
    assert sc.status == ScorecardStatus.SUBMITTED


async def test_does_not_touch_drafts():
    from datetime import date
    from app.models.mentee import Mentee
    from app.models.property import Property
    from app.models.shift import Shift

    mentor = await User.create(
        email="d@x.com", password_hash="x", full_name="D", role=UserRole.MENTOR
    )
    prop = await Property.create(name="PD")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    sc = await Scorecard.create(shift=shift, created_by=mentor)
    await lock_expired_scorecards()
    sc = await Scorecard.get(id=sc.id)
    assert sc.status == ScorecardStatus.DRAFT
