from enum import Enum

from tortoise import fields
from tortoise.models import Model


class NotificationType(str, Enum):
    DAY_ALL_SUBMITTED = "day_all_submitted"
    SCORECARD_SUBMITTED = "scorecard_submitted"
    SCORECARD_EDITED_AFTER_SUBMIT = "scorecard_edited_after_submit"


class Notification(Model):
    id = fields.BigIntField(primary_key=True)
    user = fields.ForeignKeyField("models.User", related_name="notifications")
    type = fields.CharEnumField(NotificationType, max_length=32)
    payload_json = fields.JSONField()
    read_at = fields.DatetimeField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        table = "notifications"
