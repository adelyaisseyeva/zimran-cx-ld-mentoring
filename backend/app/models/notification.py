from enum import Enum

from tortoise import fields
from tortoise.models import Model


class NotificationType(str, Enum):
    DAY_ALL_SUBMITTED = "day_all_submitted"


class Notification(Model):
    id = fields.BigIntField(primary_key=True)
    user = fields.ForeignKeyField("models.User", related_name="notifications")
    type = fields.CharEnumField(NotificationType, max_length=32)
    payload_json = fields.JSONField()
    read_at = fields.DatetimeField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        table = "notifications"
