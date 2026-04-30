from enum import Enum

from tortoise import fields
from tortoise.models import Model


class ScorecardStatus(str, Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    LOCKED = "locked"


class CriterionKey(str, Enum):
    TECH_PROFICIENCY = "tech_proficiency"
    TONE_CASCADES = "tone_cascades"
    ATTENTION = "attention"
    LEARNING_CURVE = "learning_curve"
    PRODUCTIVITY_PACE = "productivity_pace"
    DISCIPLINE_ENGAGEMENT = "discipline_engagement"


CRITERION_KEYS: list[str] = [k.value for k in CriterionKey]


class Scorecard(Model):
    id = fields.BigIntField(primary_key=True)
    shift = fields.OneToOneField("models.Shift", related_name="scorecard")
    status = fields.CharEnumField(ScorecardStatus, max_length=16, default=ScorecardStatus.DRAFT)
    submitted_at = fields.DatetimeField(null=True)
    locked_at = fields.DatetimeField(null=True)
    strengths = fields.TextField(null=True)
    areas_for_improvement = fields.TextField(null=True)
    created_by = fields.ForeignKeyField("models.User", related_name="scorecards_created")
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "scorecards"


class ScorecardCriterion(Model):
    id = fields.BigIntField(primary_key=True)
    scorecard = fields.ForeignKeyField("models.Scorecard", related_name="criteria")
    criterion_key = fields.CharEnumField(CriterionKey, max_length=32)
    score = fields.SmallIntField(null=True)  # 1..5
    comment = fields.TextField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "scorecard_criteria"
        unique_together = (("scorecard", "criterion_key"),)
