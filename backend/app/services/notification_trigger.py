from datetime import date, datetime, timedelta, timezone

from app.models.notification import Notification, NotificationType
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.shift import Shift
from app.models.user import User, UserRole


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
