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


async def _make_mentor_and_mentee():
    mentor = await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    return mentor, mentee


async def test_create_shift(client):
    cookie = await _admin_cookie(client)
    mentor, mentee = await _make_mentor_and_mentee()
    resp = await client.post(
        "/api/shifts",
        json={
            "mentee_id": mentee.id,
            "day_number": 1,
            "shift_date": "2026-05-01",
            "mentor_id": mentor.id,
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 201
    assert resp.json()["day_number"] == 1


async def test_create_shift_duplicate_day_rejected(client):
    cookie = await _admin_cookie(client)
    mentor, mentee = await _make_mentor_and_mentee()
    payload = {
        "mentee_id": mentee.id,
        "day_number": 1,
        "shift_date": "2026-05-01",
        "mentor_id": mentor.id,
    }
    await client.post("/api/shifts", json=payload, cookies={"session": cookie})
    resp = await client.post("/api/shifts", json=payload, cookies={"session": cookie})
    assert resp.status_code == 409


async def test_list_shifts_for_mentee(client):
    cookie = await _admin_cookie(client)
    mentor, mentee = await _make_mentor_and_mentee()
    for d in (1, 2, 3):
        await client.post(
            "/api/shifts",
            json={
                "mentee_id": mentee.id,
                "day_number": d,
                "shift_date": f"2026-05-0{d}",
                "mentor_id": mentor.id,
            },
            cookies={"session": cookie},
        )
    resp = await client.get(
        f"/api/shifts?mentee_id={mentee.id}", cookies={"session": cookie}
    )
    assert resp.json()["total"] == 3


async def test_assigned_mentor_must_be_mentor_role(client):
    cookie = await _admin_cookie(client)
    _, mentee = await _make_mentor_and_mentee()
    admin = await User.get(email="a@x.com")
    resp = await client.post(
        "/api/shifts",
        json={
            "mentee_id": mentee.id,
            "day_number": 1,
            "shift_date": "2026-05-01",
            "mentor_id": admin.id,
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 400
