from enum import Enum

from tortoise import fields
from tortoise.models import Model


class UserRole(str, Enum):
    MENTOR = "mentor"
    ADMIN = "admin"


class User(Model):
    id = fields.BigIntField(pk=True)
    email = fields.CharField(max_length=255, unique=True)
    password_hash = fields.CharField(max_length=255)
    full_name = fields.CharField(max_length=255)
    role = fields.CharEnumField(UserRole, max_length=16)
    avatar_url = fields.CharField(max_length=512, null=True)
    is_active = fields.BooleanField(default=True)
    created_at = fields.DatetimeField(auto_now_add=True)
    updated_at = fields.DatetimeField(auto_now=True)

    class Meta:
        table = "users"
