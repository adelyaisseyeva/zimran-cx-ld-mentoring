from datetime import datetime

from pydantic import BaseModel

from app.models.topic import TopicResponseStatus


class TopicCreate(BaseModel):
    day_number: int
    label: str
    display_order: int
    example: str | None = None


class TopicUpdate(BaseModel):
    label: str | None = None
    display_order: int | None = None
    is_active: bool | None = None
    example: str | None = None


class TopicOut(BaseModel):
    id: int
    day_number: int
    label: str
    display_order: int
    is_active: bool
    example: str | None = None


class TopicResponseUpsert(BaseModel):
    topic_id: int
    status: TopicResponseStatus
    reason: str | None = None


class TopicResponseOut(BaseModel):
    id: int
    topic_id: int
    status: TopicResponseStatus
    reason: str | None = None
    responded_at: datetime
