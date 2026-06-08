from app.core.security import hash_password
from app.models.topic import Topic
from app.models.user import User, UserRole


async def _admin_cookie(client):
    await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    return (
        await client.post("/api/auth/login", json={"email": "a@x.com", "password": "x"})
    ).cookies["session"]


async def test_list_topics_filtered_by_day(client):
    cookie = await _admin_cookie(client)
    await Topic.create(day_number=1, label="A", display_order=1)
    await Topic.create(day_number=2, label="B", display_order=1)
    resp = await client.get("/api/topics?day_number=1", cookies={"session": cookie})
    assert resp.json()["total"] == 1


async def test_create_topic(client):
    cookie = await _admin_cookie(client)
    resp = await client.post(
        "/api/topics",
        json={"day_number": 1, "label": "Refund", "display_order": 1},
        cookies={"session": cookie},
    )
    assert resp.status_code == 201
    assert resp.json()["label"] == "Refund"


async def test_update_topic(client):
    cookie = await _admin_cookie(client)
    t = await Topic.create(day_number=1, label="Old", display_order=1)
    resp = await client.patch(
        f"/api/topics/{t.id}",
        json={"label": "New", "display_order": 5, "is_active": False},
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    assert resp.json()["label"] == "New"
    assert resp.json()["display_order"] == 5
    assert resp.json()["is_active"] is False
