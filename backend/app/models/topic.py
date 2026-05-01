from enum import Enum

from tortoise import fields
from tortoise.models import Model


class TopicResponseStatus(str, Enum):
    COVERED = "covered"
    NOT_COVERED = "not_covered"


class Topic(Model):
    id = fields.BigIntField(primary_key=True)
    day_number = fields.SmallIntField()  # 1..3
    label = fields.CharField(max_length=512)
    display_order = fields.IntField()
    is_active = fields.BooleanField(default=True)
    example = fields.TextField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "topics"


class TopicResponse(Model):
    id = fields.BigIntField(primary_key=True)
    shift = fields.ForeignKeyField("models.Shift", related_name="topic_responses")
    topic = fields.ForeignKeyField("models.Topic", related_name="responses")
    status = fields.CharEnumField(TopicResponseStatus, max_length=16)
    reason = fields.TextField(null=True)
    responded_by = fields.ForeignKeyField("models.User", related_name="topic_responses_made")
    responded_at = fields.DatetimeField()

    class Meta:
        table = "topic_responses"
        unique_together = (("shift", "topic"),)
