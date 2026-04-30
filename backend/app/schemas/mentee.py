from datetime import date

from pydantic import BaseModel, EmailStr

from app.schemas.property import PropertyOut


class MenteeCreate(BaseModel):
    full_name: str
    email: EmailStr
    avatar_url: str | None = None
    mentoring_start_date: date
    property_id: int


class MenteeUpdate(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    avatar_url: str | None = None
    mentoring_start_date: date | None = None
    property_id: int | None = None


class MenteeOut(BaseModel):
    id: int
    full_name: str
    email: str
    avatar_url: str | None = None
    mentoring_start_date: date
    property: PropertyOut
