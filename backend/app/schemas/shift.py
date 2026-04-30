from datetime import date

from pydantic import BaseModel


class ShiftCreate(BaseModel):
    mentee_id: int
    day_number: int  # 1..3
    shift_date: date
    mentor_id: int


class ShiftUpdate(BaseModel):
    shift_date: date | None = None
    mentor_id: int | None = None


class ShiftOut(BaseModel):
    id: int
    mentee_id: int
    day_number: int
    shift_date: date
    mentor_id: int
