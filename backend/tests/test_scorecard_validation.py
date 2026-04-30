from datetime import date

from app.models.mentee import Mentee
from app.models.property import Property
from app.models.scorecard import CRITERION_KEYS, CriterionKey, Scorecard, ScorecardCriterion
from app.models.shift import Shift
from app.models.topic import Topic, TopicResponse, TopicResponseStatus
from app.models.user import User, UserRole
from app.services.scorecard_validation import (
    SubmissionValidationError,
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


async def test_fails_when_active_topic_unanswered():
    sc, shift, mentor = await _scorecard_with_all_criteria_filled()
    await Topic.create(day_number=1, label="Refund", display_order=1)
    errors = await validate_for_submission(sc)
    assert any(e.field == "topic_responses" for e in errors)


async def test_passes_with_all_topics_responded():
    sc, shift, mentor = await _scorecard_with_all_criteria_filled()
    topic = await Topic.create(day_number=1, label="Refund", display_order=1)
    from datetime import datetime, timezone

    await TopicResponse.create(
        shift=shift,
        topic=topic,
        status=TopicResponseStatus.COVERED,
        responded_by=mentor,
        responded_at=datetime.now(timezone.utc),
    )
    errors = await validate_for_submission(sc)
    assert errors == []
