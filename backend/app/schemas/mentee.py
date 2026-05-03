from datetime import date, datetime

from pydantic import BaseModel, EmailStr, field_validator

from app.schemas.property import PropertyOut


def _empty_to_none(v):
    if v == "" or v is None:
        return None
    return v


class MenteeCreate(BaseModel):
    full_name: str
    email: EmailStr | None = None
    avatar_url: str | None = None
    mentoring_start_date: date
    wave: int | None = None
    property_id: int

    @field_validator("email", mode="before")
    @classmethod
    def empty_email_to_none(cls, v):
        return _empty_to_none(v)


class MenteeUpdate(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    avatar_url: str | None = None
    mentoring_start_date: date | None = None
    wave: int | None = None
    property_id: int | None = None

    @field_validator("email", mode="before")
    @classmethod
    def empty_email_to_none(cls, v):
        return _empty_to_none(v)


class MenteeOut(BaseModel):
    id: int
    full_name: str
    email: str | None = None
    avatar_url: str | None = None
    mentoring_start_date: date
    wave: int | None = None
    property: PropertyOut
    archived_at: datetime | None = None
