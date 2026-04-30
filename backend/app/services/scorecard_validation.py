from dataclasses import dataclass

from app.models.scorecard import CRITERION_KEYS, Scorecard
from app.models.topic import Topic, TopicResponse


@dataclass
class ValidationError:
    field: str
    message: str


class SubmissionValidationError(Exception):
    def __init__(self, errors: list[ValidationError]):
        self.errors = errors
        super().__init__(f"validation failed: {len(errors)} errors")


async def validate_for_submission(scorecard: Scorecard) -> list[ValidationError]:
    errors: list[ValidationError] = []

    if not (scorecard.strengths or "").strip():
        errors.append(ValidationError("strengths", "must not be empty"))
    if not (scorecard.areas_for_improvement or "").strip():
        errors.append(ValidationError("areas_for_improvement", "must not be empty"))

    criteria = await scorecard.criteria.all()
    by_key = {c.criterion_key.value: c for c in criteria}
    for key in CRITERION_KEYS:
        c = by_key.get(key)
        if c is None or c.score is None:
            errors.append(ValidationError(f"criteria.{key}.score", "score required"))
        if c is None or not (c.comment or "").strip():
            errors.append(ValidationError(f"criteria.{key}.comment", "comment required"))

    shift = await scorecard.shift
    active_topic_ids = set(
        await Topic.filter(day_number=shift.day_number, is_active=True).values_list(
            "id", flat=True
        )
    )
    responded_topic_ids = set(
        await TopicResponse.filter(shift_id=shift.id).values_list("topic_id", flat=True)
    )
    if not active_topic_ids.issubset(responded_topic_ids):
        errors.append(
            ValidationError("topic_responses", "all active topics must have a response")
        )

    return errors
