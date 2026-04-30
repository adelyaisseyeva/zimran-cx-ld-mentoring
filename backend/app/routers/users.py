from fastapi import APIRouter, Depends, HTTPException, status

from app.auth.deps import require_admin_dep
from app.auth.security import hash_password
from app.models.user import User
from app.schemas.common import ListResponse
from app.schemas.user import UserCreate, UserOut, UserUpdate

router = APIRouter(prefix="/api/users", tags=["users"], dependencies=[Depends(require_admin_dep)])


def _to_out(u: User) -> UserOut:
    return UserOut(
        id=u.id,
        email=u.email,
        full_name=u.full_name,
        role=u.role.value,
        avatar_url=u.avatar_url,
        is_active=u.is_active,
    )


@router.get("", response_model=ListResponse[UserOut])
async def list_users():
    users = await User.all().order_by("id")
    return ListResponse[UserOut](items=[_to_out(u) for u in users], total=len(users))


@router.post("", response_model=UserOut, status_code=201)
async def create_user(body: UserCreate):
    if await User.exists(email=body.email):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="email already in use")
    user = await User.create(
        email=body.email,
        password_hash=hash_password(body.password),
        full_name=body.full_name,
        role=body.role,
        avatar_url=body.avatar_url,
    )
    return _to_out(user)


@router.patch("/{user_id}", response_model=UserOut)
async def update_user(user_id: int, body: UserUpdate):
    user = await User.get_or_none(id=user_id)
    if user is None:
        raise HTTPException(status_code=404)
    if body.full_name is not None:
        user.full_name = body.full_name
    if body.avatar_url is not None:
        user.avatar_url = body.avatar_url
    if body.is_active is not None:
        user.is_active = body.is_active
    if body.password is not None:
        user.password_hash = hash_password(body.password)
    await user.save()
    return _to_out(user)
