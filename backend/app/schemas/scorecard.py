from datetime import datetime

from pydantic import BaseModel

from app.models.scorecard import CriterionKey, ScorecardStatus


class CriterionUpdate(BaseModel):
    criterion_key: CriterionKey
    score: int | None = None
    comment: str | None = None


class CriterionOut(BaseModel):
    criterion_key: CriterionKey
    score: int | None = None
    comment: str | None = None


class ScorecardDraftUpdate(BaseModel):
    strengths: str | None = None
    areas_for_improvement: str | None = None
    criteria: list[CriterionUpdate] | None = None


class ScorecardOut(BaseModel):
    id: int
    shift_id: int
    status: ScorecardStatus
    submitted_at: datetime | None = None
    locked_at: datetime | None = None
    strengths: str | None = None
    areas_for_improvement: str | None = None
    criteria: list[CriterionOut]
    updated_at: datetime
