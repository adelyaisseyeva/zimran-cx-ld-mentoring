from datetime import date

import pytest
from tortoise.exceptions import IntegrityError

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.scorecard import (
    CRITERION_KEYS,
    CriterionKey,
    Scorecard,
    ScorecardCriterion,
    ScorecardStatus,
)
from app.models.shift import Shift
from app.models.user import User, UserRole


async def _shift():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="M", email="m@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="m1@x.com", password_hash="x", full_name="M1", role=UserRole.MENTOR
    )
    return await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )


async def test_create_scorecard_defaults_to_draft():
    shift = await _shift()
    user = await User.first()
    sc = await Scorecard.create(shift=shift, created_by=user)
    assert sc.status == ScorecardStatus.DRAFT
    assert sc.submitted_at is None


async def test_one_scorecard_per_shift():
    shift = await _shift()
    user = await User.first()
    await Scorecard.create(shift=shift, created_by=user)
    with pytest.raises(IntegrityError):
        await Scorecard.create(shift=shift, created_by=user)


async def test_criterion_keys_complete():
    assert len(CRITERION_KEYS) == 6
    assert set(CRITERION_KEYS) == {k.value for k in CriterionKey}


async def test_unique_criterion_per_scorecard():
    shift = await _shift()
    user = await User.first()
    sc = await Scorecard.create(shift=shift, created_by=user)
    await ScorecardCriterion.create(scorecard=sc, criterion_key=CriterionKey.TECH_PROFICIENCY)
    with pytest.raises(IntegrityError):
        await ScorecardCriterion.create(scorecard=sc, criterion_key=CriterionKey.TECH_PROFICIENCY)
