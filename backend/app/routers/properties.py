from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.deps import require_admin_dep
from app.models.property import Property
from app.schemas.common import ListResponse
from app.schemas.property import PropertyCreate, PropertyOut, PropertyUpdate

router = APIRouter(
    prefix="/api/properties",
    tags=["properties"],
    dependencies=[Depends(require_admin_dep)],
)


def _to_out(p: Property) -> PropertyOut:
    return PropertyOut(id=p.id, name=p.name, is_active=p.is_active)


@router.get("", response_model=ListResponse[PropertyOut])
async def list_properties():
    items = await Property.all().order_by("name")
    return ListResponse[PropertyOut](items=[_to_out(p) for p in items], total=len(items))


@router.post("", response_model=PropertyOut, status_code=201)
async def create_property(body: PropertyCreate):
    if await Property.exists(name=body.name):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="name already in use")
    p = await Property.create(name=body.name)
    return _to_out(p)


@router.patch("/{property_id}", response_model=PropertyOut)
async def update_property(property_id: int, body: PropertyUpdate):
    p = await Property.get_or_none(id=property_id)
    if p is None:
        raise HTTPException(status_code=404)
    if body.name is not None and body.name != p.name:
        if await Property.exists(name=body.name):
            raise HTTPException(status_code=409, detail="name already in use")
        p.name = body.name
    if body.is_active is not None:
        p.is_active = body.is_active
    await p.save()
    return _to_out(p)
