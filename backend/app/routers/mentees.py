from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import require_admin_dep, require_mentor_or_admin_dep
from app.models.mentee import Mentee
from app.models.property import Property
from app.schemas.common import ListResponse
from app.schemas.mentee import MenteeCreate, MenteeOut, MenteeUpdate
from app.schemas.property import PropertyOut

router = APIRouter(prefix="/api/mentees", tags=["mentees"])


async def _to_out(m: Mentee) -> MenteeOut:
    p = await m.property
    return MenteeOut(
        id=m.id,
        full_name=m.full_name,
        email=m.email,
        avatar_url=m.avatar_url,
        mentoring_start_date=m.mentoring_start_date,
        wave=m.wave,
        property=PropertyOut(id=p.id, name=p.name, is_active=p.is_active),
        archived_at=m.archived_at,
    )


@router.get(
    "",
    response_model=ListResponse[MenteeOut],
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def list_mentees(archived: bool = False):
    qs = Mentee.filter(deleted_at__isnull=True)
    if archived:
        qs = qs.filter(archived_at__not_isnull=True)
    else:
        qs = qs.filter(archived_at__isnull=True)
    items = await qs.order_by("-mentoring_start_date", "id")
    return ListResponse[MenteeOut](
        items=[await _to_out(m) for m in items], total=len(items)
    )


@router.get(
    "/{mentee_id}",
    response_model=MenteeOut,
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def get_mentee(mentee_id: int):
    m = await Mentee.get_or_none(id=mentee_id, deleted_at__isnull=True)
    if m is None:
        raise HTTPException(status_code=404)
    return await _to_out(m)


@router.post(
    "",
    response_model=MenteeOut,
    status_code=201,
    dependencies=[Depends(require_admin_dep)],
)
async def create_mentee(body: MenteeCreate):
    prop = await Property.get_or_none(id=body.property_id)
    if prop is None:
        raise HTTPException(status_code=400, detail="property not found")
    m = await Mentee.create(
        full_name=body.full_name,
        email=body.email,
        avatar_url=body.avatar_url,
        mentoring_start_date=body.mentoring_start_date,
        wave=body.wave,
        property=prop,
    )
    return await _to_out(m)


@router.patch(
    "/{mentee_id}",
    response_model=MenteeOut,
    dependencies=[Depends(require_admin_dep)],
)
async def update_mentee(mentee_id: int, body: MenteeUpdate):
    m = await Mentee.get_or_none(id=mentee_id, deleted_at__isnull=True)
    if m is None:
        raise HTTPException(status_code=404)
    if body.full_name is not None:
        m.full_name = body.full_name
    if body.email is not None:
        m.email = body.email
    if body.avatar_url is not None:
        m.avatar_url = body.avatar_url
    if body.mentoring_start_date is not None:
        m.mentoring_start_date = body.mentoring_start_date
    if body.wave is not None:
        m.wave = body.wave
    if body.property_id is not None:
        prop = await Property.get_or_none(id=body.property_id)
        if prop is None:
            raise HTTPException(status_code=400, detail="property not found")
        m.property = prop
    await m.save()
    return await _to_out(m)


@router.delete(
    "/{mentee_id}",
    status_code=204,
    dependencies=[Depends(require_admin_dep)],
)
async def delete_mentee(mentee_id: int):
    m = await Mentee.get_or_none(id=mentee_id, deleted_at__isnull=True)
    if m is None:
        raise HTTPException(status_code=404)
    m.deleted_at = datetime.now(timezone.utc)
    await m.save()


@router.post(
    "/{mentee_id}/archive",
    response_model=MenteeOut,
    dependencies=[Depends(require_admin_dep)],
)
async def archive_mentee(mentee_id: int):
    m = await Mentee.get_or_none(id=mentee_id, deleted_at__isnull=True)
    if m is None:
        raise HTTPException(status_code=404)
    if m.archived_at is None:
        m.archived_at = datetime.now(timezone.utc)
        await m.save()
    return await _to_out(m)


@router.post(
    "/{mentee_id}/unarchive",
    response_model=MenteeOut,
    dependencies=[Depends(require_admin_dep)],
)
async def unarchive_mentee(mentee_id: int):
    m = await Mentee.get_or_none(id=mentee_id, deleted_at__isnull=True)
    if m is None:
        raise HTTPException(status_code=404)
    if m.archived_at is not None:
        m.archived_at = None
        await m.save()
    return await _to_out(m)
