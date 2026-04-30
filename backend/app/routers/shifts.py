from fastapi import APIRouter, Depends, HTTPException

from app.auth.deps import require_admin_dep, require_mentor_or_admin_dep
from app.models.shift import Shift
from app.models.user import User, UserRole
from app.schemas.common import ListResponse
from app.schemas.shift import ShiftCreate, ShiftOut, ShiftUpdate

router = APIRouter(prefix="/api/shifts", tags=["shifts"])


async def _to_out(s: Shift) -> ShiftOut:
    return ShiftOut(
        id=s.id,
        mentee_id=s.mentee_id,
        day_number=s.day_number,
        shift_date=s.shift_date,
        mentor_id=s.mentor_id,
    )


@router.get(
    "",
    response_model=ListResponse[ShiftOut],
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def list_shifts(
    mentee_id: int | None = None,
    mentor_id: int | None = None,
    shift_date: str | None = None,
):
    qs = Shift.all().order_by("shift_date", "day_number")
    if mentee_id is not None:
        qs = qs.filter(mentee_id=mentee_id)
    if mentor_id is not None:
        qs = qs.filter(mentor_id=mentor_id)
    if shift_date is not None:
        qs = qs.filter(shift_date=shift_date)
    items = await qs
    return ListResponse[ShiftOut](items=[await _to_out(s) for s in items], total=len(items))


@router.post(
    "",
    response_model=ShiftOut,
    status_code=201,
    dependencies=[Depends(require_admin_dep)],
)
async def create_shift(body: ShiftCreate):
    if body.day_number not in (1, 2, 3):
        raise HTTPException(status_code=400, detail="day_number must be 1, 2, or 3")
    mentor = await User.get_or_none(id=body.mentor_id)
    if mentor is None or mentor.role != UserRole.MENTOR:
        raise HTTPException(status_code=400, detail="mentor_id must reference a mentor user")
    if await Shift.exists(mentee_id=body.mentee_id, day_number=body.day_number):
        raise HTTPException(status_code=409, detail="shift already exists for this mentee/day")
    s = await Shift.create(
        mentee_id=body.mentee_id,
        day_number=body.day_number,
        shift_date=body.shift_date,
        mentor_id=body.mentor_id,
    )
    return await _to_out(s)


@router.patch(
    "/{shift_id}",
    response_model=ShiftOut,
    dependencies=[Depends(require_admin_dep)],
)
async def update_shift(shift_id: int, body: ShiftUpdate):
    s = await Shift.get_or_none(id=shift_id)
    if s is None:
        raise HTTPException(status_code=404)
    if body.shift_date is not None:
        s.shift_date = body.shift_date
    if body.mentor_id is not None:
        mentor = await User.get_or_none(id=body.mentor_id)
        if mentor is None or mentor.role != UserRole.MENTOR:
            raise HTTPException(status_code=400, detail="mentor_id must reference a mentor user")
        s.mentor_id = body.mentor_id
    await s.save()
    return await _to_out(s)
