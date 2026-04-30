from pydantic import BaseModel


class PropertyCreate(BaseModel):
    name: str


class PropertyUpdate(BaseModel):
    name: str | None = None
    is_active: bool | None = None


class PropertyOut(BaseModel):
    id: int
    name: str
    is_active: bool
