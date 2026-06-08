from app.core.security import hash_password
from app.models.user import User, UserRole


async def _make_user(email="alice@x.com", password="hunter2", role=UserRole.MENTOR):
    return await User.create(
        email=email,
        password_hash=hash_password(password),
        full_name="A",
        role=role,
    )


async def test_login_success(client):
    await _make_user()
    resp = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "hunter2"}
    )
    assert resp.status_code == 200
    assert resp.cookies.get("session") is not None
    assert resp.json()["user"]["email"] == "alice@x.com"


async def test_login_wrong_password(client):
    await _make_user()
    resp = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "wrong"}
    )
    assert resp.status_code == 401


async def test_login_inactive_blocked(client):
    user = await _make_user()
    user.is_active = False
    await user.save()
    resp = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "hunter2"}
    )
    assert resp.status_code == 401


async def test_me_requires_auth(client):
    resp = await client.get("/api/auth/me")
    assert resp.status_code == 401


async def test_me_returns_user(client):
    await _make_user()
    login = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "hunter2"}
    )
    cookie = login.cookies["session"]
    resp = await client.get("/api/auth/me", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json()["email"] == "alice@x.com"


async def test_logout_clears_cookie(client):
    await _make_user()
    login = await client.post(
        "/api/auth/login", json={"email": "alice@x.com", "password": "hunter2"}
    )
    cookie = login.cookies["session"]
    resp = await client.post("/api/auth/logout", cookies={"session": cookie})
    assert resp.status_code == 204
