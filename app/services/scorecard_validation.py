from dataclasses import dataclass

from app.models.scorecard import CRITERION_KEYS, Scorecard


@dataclass
class ValidationError:
    field: str
    message: str


class SubmissionValidationError(Exception):
    def __init__(self, errors: list[ValidationError]):
        self.errors = errors
        super().__init__(f"validation failed: {len(errors)} errors")


async def validate_for_submission(scorecard: Scorecard) -> list[ValidationError]:
    """Submission requires every criterion (score + comment) plus the
    strengths / areas-for-improvement free-text fields. The day's topic
    checklist is informational and is intentionally NOT enforced here."""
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

    return errors
