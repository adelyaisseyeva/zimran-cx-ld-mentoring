from tortoise import fields
from tortoise.models import Model


class Mentee(Model):
    id = fields.BigIntField(primary_key=True)
    full_name = fields.CharField(max_length=255)
    email = fields.CharField(max_length=255, null=True)
    avatar_url = fields.CharField(max_length=512, null=True)
    mentoring_start_date = fields.DateField()
    wave = fields.IntField(null=True)
    property = fields.ForeignKeyField("models.Property", related_name="mentees")
    archived_at = fields.DatetimeField(null=True)
    deleted_at = fields.DatetimeField(null=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "mentees"
