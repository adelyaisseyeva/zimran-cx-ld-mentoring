from datetime import date

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.scorecard import CRITERION_KEYS, CriterionKey, Scorecard, ScorecardCriterion
from app.models.shift import Shift
from app.models.topic import Topic
from app.models.user import User, UserRole
from app.services.scorecard_validation import (
    SubmissionValidationError,  # noqa: F401  # re-exported helper
    validate_for_submission,
)


async def _scorecard_with_all_criteria_filled():
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    mentor = await User.create(
        email="m@x.com", password_hash="x", full_name="M", role=UserRole.MENTOR
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    sc = await Scorecard.create(shift=shift, created_by=mentor)
    sc.strengths = "Good"
    sc.areas_for_improvement = "More speed"
    await sc.save()
    for k in CRITERION_KEYS:
        await ScorecardCriterion.create(
            scorecard=sc,
            criterion_key=CriterionKey(k),
            score=4,
            comment="ok",
        )
    return sc, shift, mentor


async def test_passes_when_complete_and_topics_responded():
    sc, shift, mentor = await _scorecard_with_all_criteria_filled()
    # No active topics for day 1 -> nothing required
    errors = await validate_for_submission(sc)
    assert errors == []


async def test_fails_when_strengths_empty():
    sc, _, _ = await _scorecard_with_all_criteria_filled()
    sc.strengths = ""
    await sc.save()
    errors = await validate_for_submission(sc)
    assert any(e.field == "strengths" for e in errors)


async def test_fails_when_criterion_missing_comment():
    sc, _, _ = await _scorecard_with_all_criteria_filled()
    crit = await ScorecardCriterion.filter(scorecard=sc).first()
    crit.comment = ""
    await crit.save()
    errors = await validate_for_submission(sc)
    assert any(e.field.startswith("criteria.") for e in errors)


async def test_topic_checklist_is_not_required_for_submission():
    """Day-checklist topics are informational; submission must succeed even
    if some active topics for the day haven't been answered yet."""
    sc, _shift, _mentor = await _scorecard_with_all_criteria_filled()
    await Topic.create(day_number=1, label="Refund", display_order=1)
    errors = await validate_for_submission(sc)
    assert errors == []
