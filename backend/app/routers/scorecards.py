from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse

from app.auth.deps import current_user, require_mentor_or_admin_dep
from app.models.scorecard import (
    CRITERION_KEYS,
    CriterionKey,
    Scorecard,
    ScorecardCriterion,
    ScorecardStatus,
)
from app.models.shift import Shift
from app.models.user import User, UserRole
from app.schemas.scorecard import CriterionOut, ScorecardDraftUpdate, ScorecardOut
from app.services.scorecard_validation import validate_for_submission
from app.services.summary_generator import generate_summary

router = APIRouter(prefix="/api/scorecards", tags=["scorecards"])


async def _to_out(sc: Scorecard) -> ScorecardOut:
    criteria = await sc.criteria.all().order_by("id")
    return ScorecardOut(
        id=sc.id,
        shift_id=sc.shift_id,
        status=sc.status,
        submitted_at=sc.submitted_at,
        locked_at=sc.locked_at,
        strengths=sc.strengths,
        areas_for_improvement=sc.areas_for_improvement,
        criteria=[
            CriterionOut(
                criterion_key=c.criterion_key, score=c.score, comment=c.comment
            )
            for c in criteria
        ],
        updated_at=sc.updated_at,
    )


async def _get_or_create(shift: Shift, user: User) -> Scorecard:
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is not None:
        return sc
    sc = await Scorecard.create(shift=shift, created_by=user)
    for k in CRITERION_KEYS:
        await ScorecardCriterion.create(scorecard=sc, criterion_key=CriterionKey(k))
    return sc


@router.get(
    "/by-shift/{shift_id}",
    response_model=ScorecardOut,
    dependencies=[Depends(require_mentor_or_admin_dep)],
)
async def get_by_shift(shift_id: int, user: User = Depends(current_user)):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    # Any mentor or admin sees the same scaffold; only the assigned mentor
    # (or an admin) can edit via PATCH/submit.
    sc = await _get_or_create(shift, user)
    return await _to_out(sc)


def _can_edit(user: User, shift: Shift) -> bool:
    return user.role == UserRole.ADMIN or (
        user.role == UserRole.MENTOR and shift.mentor_id == user.id
    )


@router.patch("/by-shift/{shift_id}", response_model=ScorecardOut)
async def update_draft(
    shift_id: int,
    body: ScorecardDraftUpdate,
    user: User = Depends(current_user),
):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    if not _can_edit(user, shift):
        raise HTTPException(status_code=403, detail="not allowed to edit this scorecard")
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is None:
        raise HTTPException(status_code=404)
    if sc.status == ScorecardStatus.LOCKED:
        raise HTTPException(status_code=409, detail="scorecard is locked")
    was_submitted = sc.status == ScorecardStatus.SUBMITTED
    if body.strengths is not None:
        sc.strengths = body.strengths
    if body.areas_for_improvement is not None:
        sc.areas_for_improvement = body.areas_for_improvement
    await sc.save()
    if body.criteria:
        for incoming in body.criteria:
            crit = await ScorecardCriterion.get_or_none(
                scorecard=sc, criterion_key=incoming.criterion_key
            )
            if crit is None:
                continue  # criterion key unknown
            if incoming.score is not None:
                crit.score = incoming.score
            if incoming.comment is not None:
                crit.comment = incoming.comment
            await crit.save()
    if was_submitted:
        from app.services.notification_trigger import (
            notify_scorecard_edited_after_submit,
        )

        await notify_scorecard_edited_after_submit(sc, user)
    return await _to_out(sc)


@router.post("/by-shift/{shift_id}/submit", response_model=ScorecardOut)
async def submit_scorecard(shift_id: int, user: User = Depends(current_user)):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    if not _can_edit(user, shift):
        raise HTTPException(status_code=403)
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is None:
        raise HTTPException(status_code=404)
    if sc.status == ScorecardStatus.LOCKED:
        raise HTTPException(status_code=409, detail="scorecard is locked")
    errors = await validate_for_submission(sc)
    if errors:
        return JSONResponse(
            status_code=400,
            content={
                "message": "validation failed",
                "errors": [{"field": e.field, "message": e.message} for e in errors],
            },
        )
    just_submitted = False
    if sc.status == ScorecardStatus.DRAFT:
        sc.status = ScorecardStatus.SUBMITTED
        sc.submitted_at = datetime.now(timezone.utc)
        await sc.save()
        just_submitted = True
    # Trigger notifications (sync path)
    from app.services.notification_trigger import (
        maybe_notify_day_complete,
        notify_scorecard_submitted,
    )

    if just_submitted:
        await notify_scorecard_submitted(sc, user)
    await maybe_notify_day_complete(shift.shift_date)
    return await _to_out(sc)


@router.post("/by-shift/{shift_id}/summary")
async def generate_scorecard_summary(shift_id: int, user: User = Depends(current_user)):
    shift = await Shift.get_or_none(id=shift_id)
    if shift is None:
        raise HTTPException(status_code=404)
    if not _can_edit(user, shift):
        raise HTTPException(status_code=403)
    sc = await Scorecard.get_or_none(shift_id=shift.id)
    if sc is None:
        raise HTTPException(status_code=404, detail="scorecard not started")
    text = await generate_summary(sc)
    return {"summary": text}
