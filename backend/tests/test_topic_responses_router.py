from datetime import date

from app.auth.security import hash_password
from app.models.mentee import Mentee
from app.models.property import Property
from app.models.shift import Shift
from app.models.topic import Topic, TopicResponseStatus
from app.models.user import User, UserRole


async def _login(client, email, password="x"):
    return (
        await client.post("/api/auth/login", json={"email": email, "password": password})
    ).cookies["session"]


async def _setup_shift_with_topic():
    mentor = await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    topic = await Topic.create(day_number=1, label="Refund", display_order=1)
    return mentor, shift, topic


async def test_upsert_topic_response(client):
    mentor, shift, topic = await _setup_shift_with_topic()
    cookie = await _login(client, "m@x.com")
    resp = await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "covered"},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "covered"


async def test_upsert_changes_status(client):
    mentor, shift, topic = await _setup_shift_with_topic()
    cookie = await _login(client, "m@x.com")
    await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "covered"},
        cookies={"session": cookie},
    )
    resp = await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "not_covered", "reason": "ran out of time"},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "not_covered"
    assert resp.json()["reason"] == "ran out of time"


async def test_other_mentor_cannot_upsert(client):
    mentor, shift, topic = await _setup_shift_with_topic()
    other = await User.create(
        email="o@x.com", password_hash=hash_password("x"), full_name="O", role=UserRole.MENTOR
    )
    cookie = await _login(client, "o@x.com")
    resp = await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "covered"},
        cookies={"session": cookie},
    )
    assert resp.status_code == 403


async def test_list_topic_responses_for_shift(client):
    mentor, shift, topic = await _setup_shift_with_topic()
    cookie = await _login(client, "m@x.com")
    await client.put(
        f"/api/shifts/{shift.id}/topic-responses",
        json={"topic_id": topic.id, "status": "covered"},
        cookies={"session": cookie},
    )
    resp = await client.get(
        f"/api/shifts/{shift.id}/topic-responses", cookies={"session": cookie}
    )
    assert resp.status_code == 200
    assert resp.json()["total"] == 1
