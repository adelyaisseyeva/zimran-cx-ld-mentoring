from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import current_user, require_admin_dep
from app.models.notification import Notification
from app.models.user import User
from app.schemas.common import ListResponse
from app.schemas.notification import NotificationOut

router = APIRouter(
    prefix="/api/notifications",
    tags=["notifications"],
    dependencies=[Depends(require_admin_dep)],
)


def _to_out(n: Notification) -> NotificationOut:
    return NotificationOut(
        id=n.id,
        type=n.type.value,
        payload_json=n.payload_json,
        read_at=n.read_at,
        created_at=n.created_at,
    )


@router.get("", response_model=ListResponse[NotificationOut])
async def list_notifications(user: User = Depends(current_user)):
    items = await Notification.filter(user_id=user.id).order_by("-created_at")
    return ListResponse[NotificationOut](items=[_to_out(n) for n in items], total=len(items))


@router.post("/{notification_id}/read", status_code=204)
async def mark_read(notification_id: int, user: User = Depends(current_user)):
    n = await Notification.get_or_none(id=notification_id, user_id=user.id)
    if n is None:
        raise HTTPException(status_code=404)
    if n.read_at is None:
        n.read_at = datetime.now(timezone.utc)
        await n.save()
