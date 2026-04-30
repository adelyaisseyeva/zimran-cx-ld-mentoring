from datetime import timedelta

import pytest

from app.auth.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_and_verify_password():
    h = hash_password("secret123")
    assert verify_password("secret123", h)
    assert not verify_password("wrong", h)


def test_jwt_round_trip():
    token = create_access_token({"sub": "42", "role": "admin"})
    payload = decode_access_token(token)
    assert payload["sub"] == "42"
    assert payload["role"] == "admin"


def test_jwt_expired():
    token = create_access_token({"sub": "1"}, expires_delta=timedelta(seconds=-1))
    with pytest.raises(ValueError, match="expired"):
        decode_access_token(token)


def test_jwt_tampered():
    token = create_access_token({"sub": "1"}) + "x"
    with pytest.raises(ValueError):
        decode_access_token(token)
