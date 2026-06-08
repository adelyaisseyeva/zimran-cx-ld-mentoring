from app.core.security import hash_password
from app.models.property import Property
from app.models.user import User, UserRole


async def _admin_cookie(client):
    await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    resp = await client.post("/api/auth/login", json={"email": "a@x.com", "password": "x"})
    return resp.cookies["session"]


async def test_list_properties_empty(client):
    cookie = await _admin_cookie(client)
    resp = await client.get("/api/properties", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json() == {"items": [], "total": 0}


async def test_create_property(client):
    cookie = await _admin_cookie(client)
    resp = await client.post(
        "/api/properties", json={"name": "Property A"}, cookies={"session": cookie}
    )
    assert resp.status_code == 201
    assert resp.json()["name"] == "Property A"


async def test_create_property_duplicate_name(client):
    cookie = await _admin_cookie(client)
    await Property.create(name="Dup")
    resp = await client.post(
        "/api/properties", json={"name": "Dup"}, cookies={"session": cookie}
    )
    assert resp.status_code == 409


async def test_update_property(client):
    cookie = await _admin_cookie(client)
    p = await Property.create(name="Old")
    resp = await client.patch(
        f"/api/properties/{p.id}",
        json={"name": "New", "is_active": False},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["name"] == "New"
    assert resp.json()["is_active"] is False
