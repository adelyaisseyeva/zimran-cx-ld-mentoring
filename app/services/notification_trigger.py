from datetime import date, datetime, timedelta, timezone

from app.models.mentee import Mentee
from app.models.notification import Notification, NotificationType
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.shift import Shift
from app.models.user import User, UserRole


async def _scorecard_payload(sc: Scorecard, by_user: User) -> dict:
    shift = await Shift.get(id=sc.shift_id)
    mentee = await Mentee.get(id=shift.mentee_id)
    return {
        "scorecard_id": sc.id,
        "shift_id": sc.shift_id,
        "mentee_id": mentee.id,
        "mentee_name": mentee.full_name,
        "day_number": shift.day_number,
        "shift_date": shift.shift_date.isoformat(),
        "by_user_id": by_user.id,
        "by_user_name": by_user.full_name,
    }


async def notify_scorecard_submitted(sc: Scorecard, by_user: User) -> int:
    """Fan out a SCORECARD_SUBMITTED notification to every active admin."""
    admins = await User.filter(role=UserRole.ADMIN, is_active=True)
    if not admins:
        return 0
    payload = await _scorecard_payload(sc, by_user)
    for admin in admins:
        await Notification.create(
            user=admin,
            type=NotificationType.SCORECARD_SUBMITTED,
            payload_json=payload,
        )
    return len(admins)


async def notify_scorecard_edited_after_submit(
    sc: Scorecard, by_user: User
) -> int:
    """Fire once per scorecard. Subsequent edits are silently ignored."""
    admins = await User.filter(role=UserRole.ADMIN, is_active=True)
    if not admins:
        return 0
    existing = await Notification.filter(
        type=NotificationType.SCORECARD_EDITED_AFTER_SUBMIT,
        user_id__in=[a.id for a in admins],
    ).values_list("payload_json", flat=True)
    if any(p.get("scorecard_id") == sc.id for p in existing):
        return 0
    payload = await _scorecard_payload(sc, by_user)
    for admin in admins:
        await Notification.create(
            user=admin,
            type=NotificationType.SCORECARD_EDITED_AFTER_SUBMIT,
            payload_json=payload,
        )
    return len(admins)


async def maybe_notify_day_complete(shift_date: date) -> bool:
    """If every shift on shift_date has a submitted-or-locked scorecard,
    create one notification per admin user (idempotent).
    Returns True if a new batch of notifications was created."""
    shifts = await Shift.filter(shift_date=shift_date).only("id")
    if not shifts:
        return False
    shift_ids = [s.id for s in shifts]
    completed_count = await Scorecard.filter(
        shift_id__in=shift_ids,
        status__in=[ScorecardStatus.SUBMITTED, ScorecardStatus.LOCKED],
    ).count()
    if completed_count != len(shift_ids):
        return False

    iso = shift_date.isoformat()
    existing = await Notification.filter(
        type=NotificationType.DAY_ALL_SUBMITTED,
    ).values_list("payload_json", flat=True)
    if any(p.get("shift_date") == iso for p in existing):
        return False

    admins = await User.filter(role=UserRole.ADMIN, is_active=True)
    for admin in admins:
        await Notification.create(
            user=admin,
            type=NotificationType.DAY_ALL_SUBMITTED,
            payload_json={"shift_date": iso, "shift_count": len(shift_ids)},
        )
    return True


async def scan_recent_dates_for_completion(days_back: int = 7) -> int:
    """Backstop: scan recent shift_dates for day-complete state."""
    cutoff = (datetime.now(timezone.utc).date() - timedelta(days=days_back))
    dates = await Shift.filter(shift_date__gte=cutoff).distinct().values_list(
        "shift_date", flat=True
    )
    fired = 0
    for d in set(dates):
        if await maybe_notify_day_complete(d):
            fired += 1
    return fired
