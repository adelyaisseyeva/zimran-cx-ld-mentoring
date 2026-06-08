from app.core.security import hash_password
from app.models.user import User, UserRole


async def _login_as(client, email: str, password: str = "x"):
    resp = await client.post("/api/auth/login", json={"email": email, "password": password})
    return resp.cookies["session"]


async def _make_admin(email="admin@x.com", password="x"):
    return await User.create(
        email=email, password_hash=hash_password(password), full_name="A", role=UserRole.ADMIN
    )


async def _make_mentor(email="m@x.com", password="x"):
    return await User.create(
        email=email, password_hash=hash_password(password), full_name="M", role=UserRole.MENTOR
    )


async def test_list_users_requires_admin(client):
    await _make_mentor()
    cookie = await _login_as(client, "m@x.com")
    resp = await client.get("/api/users", cookies={"session": cookie})
    assert resp.status_code == 403


async def test_list_users_as_admin(client):
    await _make_admin()
    await _make_mentor()
    cookie = await _login_as(client, "admin@x.com")
    resp = await client.get("/api/users", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json()["total"] == 2


async def test_create_user(client):
    await _make_admin()
    cookie = await _login_as(client, "admin@x.com")
    resp = await client.post(
        "/api/users",
        json={
            "email": "new@x.com",
            "password": "secret",
            "full_name": "New",
            "role": "mentor",
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 201
    assert resp.json()["email"] == "new@x.com"


async def test_update_user(client):
    admin = await _make_admin()
    target = await _make_mentor()
    cookie = await _login_as(client, "admin@x.com")
    resp = await client.patch(
        f"/api/users/{target.id}",
        json={"full_name": "Renamed", "is_active": False},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["full_name"] == "Renamed"
    assert resp.json()["is_active"] is False
