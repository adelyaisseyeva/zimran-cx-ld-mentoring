from app.core.security import hash_password
from app.models.notification import Notification, NotificationType
from app.models.user import User, UserRole


async def _login(client, email, password="x"):
    return (
        await client.post("/api/auth/login", json={"email": email, "password": password})
    ).cookies["session"]


async def test_admin_lists_only_own_notifications(client):
    a = await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    b = await User.create(
        email="b@x.com", password_hash=hash_password("x"), full_name="B", role=UserRole.ADMIN
    )
    await Notification.create(
        user=a, type=NotificationType.DAY_ALL_SUBMITTED, payload_json={"shift_date": "2026-05-01"}
    )
    await Notification.create(
        user=b, type=NotificationType.DAY_ALL_SUBMITTED, payload_json={"shift_date": "2026-05-01"}
    )
    cookie = await _login(client, "a@x.com")
    resp = await client.get("/api/notifications", cookies={"session": cookie})
    assert resp.status_code == 200
    assert resp.json()["total"] == 1


async def test_mentor_forbidden(client):
    await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    cookie = await _login(client, "m@x.com")
    resp = await client.get("/api/notifications", cookies={"session": cookie})
    assert resp.status_code == 403


async def test_mark_read(client):
    a = await User.create(
        email="a@x.com", password_hash=hash_password("x"), full_name="A", role=UserRole.ADMIN
    )
    n = await Notification.create(
        user=a, type=NotificationType.DAY_ALL_SUBMITTED, payload_json={"shift_date": "2026-05-01"}
    )
    cookie = await _login(client, "a@x.com")
    resp = await client.post(
        f"/api/notifications/{n.id}/read", cookies={"session": cookie}
    )
    assert resp.status_code == 204
    n2 = await Notification.get(id=n.id)
    assert n2.read_at is not None
