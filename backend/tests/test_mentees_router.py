from datetime import date

from app.auth.security import hash_password
from app.models.mentee import Mentee
from app.models.property import Property
from app.models.user import User, UserRole


async def _admin_cookie(client):
    await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    return (
        await client.post("/api/auth/login", json={"email": "a@x.com", "password": "x"})
    ).cookies["session"]


async def _mentor_cookie(client):
    await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    return (
        await client.post("/api/auth/login", json={"email": "m@x.com", "password": "x"})
    ).cookies["session"]


async def test_list_mentees_visible_to_mentor(client):
    cookie = await _mentor_cookie(client)
    prop = await Property.create(name="P")
    await Mentee.create(
        full_name="Alice", email="a@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    resp = await client.get("/api/mentees", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json()["total"] == 1


async def test_mentor_cannot_create_mentee(client):
    cookie = await _mentor_cookie(client)
    prop = await Property.create(name="P")
    resp = await client.post(
        "/api/mentees",
        json={
            "full_name": "X",
            "email": "x@x.com",
            "mentoring_start_date": "2026-05-01",
            "property_id": prop.id,
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 403


async def test_admin_creates_mentee(client):
    cookie = await _admin_cookie(client)
    prop = await Property.create(name="P")
    resp = await client.post(
        "/api/mentees",
        json={
            "full_name": "Newbie",
            "email": "n@x.com",
            "mentoring_start_date": "2026-05-01",
            "property_id": prop.id,
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 201
    assert resp.json()["full_name"] == "Newbie"
    assert resp.json()["property"]["id"] == prop.id


async def test_soft_delete_mentee(client):
    cookie = await _admin_cookie(client)
    prop = await Property.create(name="P")
    m = await Mentee.create(
        full_name="X", email="x@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    resp = await client.delete(f"/api/mentees/{m.id}", cookies={"session": cookie})
    assert resp.status_code == 204
    listed = await client.get("/api/mentees", cookies={"session": cookie})
    assert listed.json()["total"] == 0
