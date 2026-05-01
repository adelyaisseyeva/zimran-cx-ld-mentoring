from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import require_admin_dep, require_mentor_or_admin_dep
from app.models.topic import Topic
from app.schemas.common import ListResponse
from app.schemas.topic import TopicCreate, TopicOut, TopicUpdate

router = APIRouter(prefix="/api/topics", tags=["topics"])


def _to_out(t: Topic) -> TopicOut:
    return TopicOut(
        id=t.id,
        day_number=t.day_number,
        label=t.label,
        display_order=t.display_order,
        is_active=t.is_active,
        example=t.example,
    )


@router.get(
    "",
    response_model=ListResponse[TopicOut],
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def list_topics(day_number: int | None = None, active_only: bool = False):
    qs = Topic.all().order_by("day_number", "display_order")
    if day_number is not None:
        qs = qs.filter(day_number=day_number)
    if active_only:
        qs = qs.filter(is_active=True)
    items = await qs
    return ListResponse[TopicOut](items=[_to_out(t) for t in items], total=len(items))


@router.post("", response_model=TopicOut, status_code=201, dependencies=[Depends(require_admin_dep)])
async def create_topic(body: TopicCreate):
    if body.day_number not in (1, 2, 3):
        raise HTTPException(status_code=400, detail="day_number must be 1, 2, or 3")
    t = await Topic.create(
        day_number=body.day_number,
        label=body.label,
        display_order=body.display_order,
        example=body.example,
    )
    return _to_out(t)


@router.patch(
    "/{topic_id}", response_model=TopicOut, dependencies=[Depends(require_admin_dep)]
)
async def update_topic(topic_id: int, body: TopicUpdate):
    t = await Topic.get_or_none(id=topic_id)
    if t is None:
        raise HTTPException(status_code=404)
    if body.label is not None:
        t.label = body.label
    if body.display_order is not None:
        t.display_order = body.display_order
    if body.is_active is not None:
        t.is_active = body.is_active
    if body.example is not None:
        t.example = body.example
    await t.save()
    return _to_out(t)
