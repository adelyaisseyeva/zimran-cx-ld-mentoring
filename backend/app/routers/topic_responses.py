from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import current_user, require_mentor_or_admin_dep
from app.models.scorecard import Scorecard, ScorecardStatus
from app.models.shift import Shift
from app.models.topic import Topic, TopicResponse
from app.models.user import User, UserRole
from app.schemas.common import ListResponse
from app.schemas.topic import TopicResponseOut, TopicResponseUpsert

router = APIRouter(prefix="/api/shifts", tags=["topic_responses"])


def _to_out(r: TopicResponse) -> TopicResponseOut:
    return TopicResponseOut(
        id=r.id,
        topic_id=r.topic_id,
        status=r.status,
        reason=r.reason,
        responded_at=r.responded_at,
    )


@router.get(
    "/{shift_id}/topic-responses",
    response_model=ListResponse[TopicResponseOut],
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def list_responses(shift_id: int):
    items = await TopicResponse.filter(shift_id=shift_id).order_by("topic_id")
    return ListResponse[TopicResponseOut](
        items=[_to_out(r) for r in items], total=len(items)
    )


@router.put("/{shift_id}/topic-responses", response_model=TopicResponseOut)
async def upsert_response(
    shift_id: int, body: TopicResponseUpsert, user: User = Depends(current_user)
):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    if user.role != UserRole.ADMIN and not (
        user.role == UserRole.MENTOR and shift.mentor_id == user.id
    ):
        raise HTTPException(status_code=403)
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is not None and sc.status == ScorecardStatus.LOCKED:
        raise HTTPException(status_code=409, detail="scorecard is locked")
    topic = await Topic.get_or_none(id=body.topic_id)
    if topic is None or topic.day_number != shift.day_number:
        raise HTTPException(status_code=400, detail="topic not valid for this shift")

    existing = await TopicResponse.get_or_none(shift_id=shift.id, topic_id=topic.id)
    now = datetime.now(timezone.utc)
    if existing:
        existing.status = body.status
        existing.reason = body.reason
        existing.responded_by = user
        existing.responded_at = now
        await existing.save()
        return _to_out(existing)
    created = await TopicResponse.create(
        shift=shift,
        topic=topic,
        status=body.status,
        reason=body.reason,
        responded_by=user,
        responded_at=now,
    )
    return _to_out(created)
