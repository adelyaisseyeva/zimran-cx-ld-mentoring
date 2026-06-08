from app.models.notification import Notification, NotificationType
from app.models.user import User, UserRole


async def test_create_notification():
    admin = await User.create(
        email="a@x.com", password_hash="x", full_name="A", role=UserRole.ADMIN
    )
    n = await Notification.create(
        user=admin,
        type=NotificationType.DAY_ALL_SUBMITTED,
        payload_json={"shift_date": "2026-05-01", "shift_count": 3},
    )
    assert n.read_at is None
    assert n.payload_json["shift_count"] == 3
