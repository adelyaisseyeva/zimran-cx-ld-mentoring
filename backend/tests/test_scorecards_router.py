from datetime import date, datetime, timedelta, timezone

from app.auth.security import hash_password
from app.models.mentee import Mentee
from app.models.property import Property
from app.models.scorecard import ScorecardStatus
from app.models.shift import Shift
from app.models.user import User, UserRole


async def _login(client, email, password="x"):
    return (
        await client.post("/api/auth/login", json={"email": email, "password": password})
    ).cookies["session"]


async def _setup():
    mentor = await User.create(
        email="m@x.com", password_hash=hash_password("x"), full_name="M", role=UserRole.MENTOR
    )
    other = await User.create(
        email="m2@x.com", password_hash=hash_password("x"), full_name="M2", role=UserRole.MENTOR
    )
    prop = await Property.create(name="P")
    mentee = await Mentee.create(
        full_name="N", email="n@x.com", mentoring_start_date=date(2026, 5, 1), property=prop
    )
    shift = await Shift.create(
        mentee=mentee, day_number=1, shift_date=date(2026, 5, 1), mentor=mentor
    )
    return mentor, other, shift


async def test_get_or_create_scorecard_lazy(client):
    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    resp = await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "draft"
    assert len(body["criteria"]) == 6


async def test_other_mentor_can_read_but_not_write(client):
    mentor, other, shift = await _setup()
    own_cookie = await _login(client, "m@x.com")
    other_cookie = await _login(client, "m2@x.com")
    # Mentor opens form -> scorecard created
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": own_cookie})
    # Other mentor can READ
    resp = await client.get(
        f"/api/scorecards/by-shift/{shift.id}", cookies={"session": other_cookie}
    )
    assert resp.status_code == 200
    # But cannot PATCH
    resp = await client.patch(
        f"/api/scorecards/by-shift/{shift.id}",
        json={"strengths": "x"},
        cookies={"session": other_cookie},
    )
    assert resp.status_code == 403


async def test_autosave_updates_fields(client):
    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    resp = await client.patch(
        f"/api/scorecards/by-shift/{shift.id}",
        json={
            "strengths": "Strong empathy",
            "criteria": [{"criterion_key": "tech_proficiency", "score": 4, "comment": "good"}],
        },
        cookies={"session": cookie},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["strengths"] == "Strong empathy"
    tech = next(c for c in body["criteria"] if c["criterion_key"] == "tech_proficiency")
    assert tech["score"] == 4


async def test_submit_validation_rejects_incomplete(client):
    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    resp = await client.post(
        f"/api/scorecards/by-shift/{shift.id}/submit", cookies={"session": cookie}
    )
    assert resp.status_code == 400
    assert "errors" in resp.json()


async def test_submit_succeeds_when_complete(client):
    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    payload = {
        "strengths": "ok",
        "areas_for_improvement": "ok",
        "criteria": [
            {"criterion_key": k, "score": 4, "comment": "ok"}
            for k in [
                "tech_proficiency",
                "tone_cascades",
                "attention",
                "learning_curve",
                "productivity_pace",
                "discipline_engagement",
            ]
        ],
    }
    await client.patch(
        f"/api/scorecards/by-shift/{shift.id}", json=payload, cookies={"session": cookie}
    )
    resp = await client.post(
        f"/api/scorecards/by-shift/{shift.id}/submit", cookies={"session": cookie}
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "submitted"


async def test_locked_scorecard_rejects_edits(client):
    from app.models.scorecard import Scorecard

    mentor, _, shift = await _setup()
    cookie = await _login(client, "m@x.com")
    await client.get(f"/api/scorecards/by-shift/{shift.id}", cookies={"session": cookie})
    sc = await Scorecard.get(shift_id=shift.id)
    sc.status = ScorecardStatus.LOCKED
    sc.submitted_at = datetime.now(timezone.utc) - timedelta(hours=25)
    sc.locked_at = datetime.now(timezone.utc)
    await sc.save()
    resp = await client.patch(
        f"/api/scorecards/by-shift/{shift.id}",
        json={"strengths": "y"},
        cookies={"session": cookie},
    )
    assert resp.status_code == 409
