from datetime import datetime

from pydantic import BaseModel


class NotificationOut(BaseModel):
    id: int
    type: str
    payload_json: dict
    read_at: datetime | None
    created_at: datetime
