from tortoise import fields
from tortoise.models import Model


class Shift(Model):
    id = fields.BigIntField(primary_key=True)
    mentee = fields.ForeignKeyField("models.Mentee", related_name="shifts")
    day_number = fields.SmallIntField()  # 1, 2, or 3
    shift_date = fields.DateField()
    mentor = fields.ForeignKeyField("models.User", related_name="shifts_as_mentor")
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "shifts"
        unique_together = (("mentee", "day_number"),)
