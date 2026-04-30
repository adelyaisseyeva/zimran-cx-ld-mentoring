from datetime import datetime, timedelta, timezone

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.models.scorecard import Scorecard, ScorecardStatus

_scheduler: AsyncIOScheduler | None = None


async def lock_expired_scorecards() -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    expired = await Scorecard.filter(
        status=ScorecardStatus.SUBMITTED, submitted_at__lt=cutoff
    )
    now = datetime.now(timezone.utc)
    for sc in expired:
        sc.status = ScorecardStatus.LOCKED
        sc.locked_at = now
        await sc.save()
    return len(expired)


async def detect_day_complete_periodic() -> None:
    from app.services.notification_trigger import scan_recent_dates_for_completion

    await scan_recent_dates_for_completion()


def start_scheduler() -> AsyncIOScheduler:
    global _scheduler
    if _scheduler is not None:
        return _scheduler
    sched = AsyncIOScheduler(timezone="UTC")
    sched.add_job(lock_expired_scorecards, "interval", minutes=15, id="lock_expired")
    sched.add_job(detect_day_complete_periodic, "interval", minutes=30, id="day_complete")
    sched.start()
    _scheduler = sched
    return sched


def stop_scheduler() -> None:
    global _scheduler
    if _scheduler is not None:
        _scheduler.shutdown(wait=False)
        _scheduler = None
