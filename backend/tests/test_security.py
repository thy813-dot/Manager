import pytest
from fastapi import HTTPException

from app.config import settings
from app.rate_limit import RateLimiter, rate_limiter
from app.security import decode_access_token


def test_security_headers(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["referrer-policy"] == "no-referrer"
    assert response.headers["cache-control"] == "no-store"
    assert "default-src 'none'" in response.headers["content-security-policy"]
    assert "camera=()" in response.headers["permissions-policy"]
    assert response.headers["strict-transport-security"] == "max-age=31536000"


def test_password_and_email_policy(client, auth_headers):
    weak_password = client.post(
        "/api/users",
        headers=auth_headers,
        json={
            "name": "Usuário",
            "email": "weak@example.com",
            "password": "weak",
        },
    )
    assert weak_password.status_code == 422
    assert all("input" not in error for error in weak_password.json()["detail"])

    invalid_email = client.post(
        "/api/users",
        headers=auth_headers,
        json={
            "name": "Usuário",
            "email": "not-an-email",
            "password": "SecurePassword123!",
        },
    )
    assert invalid_email.status_code == 422

    password_without_number = client.post(
        "/api/users",
        headers=auth_headers,
        json={
            "name": "Usuário",
            "email": "letters@example.com",
            "password": "OnlyLettersHere",
        },
    )
    assert password_without_number.status_code == 422
    assert all(
        "input" not in error for error in password_without_number.json()["detail"]
    )


def test_password_change_revokes_previous_token(client, registered_admin):
    old_token = registered_admin["access_token"]
    payload = decode_access_token(old_token)
    assert payload["sub"] == str(registered_admin["user"]["id"])
    assert payload["type"] == "access"
    assert payload["iss"] == "clinical-engineering-api"
    assert payload["aud"] == "clinical-engineering-web"
    assert payload["jti"]

    old_headers = {"Authorization": f"Bearer {old_token}"}
    changed = client.post(
        "/api/auth/change-password",
        headers=old_headers,
        json={
            "current_password": "SecurePassword123!",
            "new_password": "NewSecurePassword456!",
        },
    )
    assert changed.status_code == 200, changed.text
    new_token = changed.json()["access_token"]
    new_headers = {"Authorization": f"Bearer {new_token}"}

    assert client.get("/api/auth/me", headers=old_headers).status_code == 401
    assert client.get("/api/auth/me", headers=new_headers).status_code == 200
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "admin@example.com", "password": "SecurePassword123!"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "admin@example.com", "password": "NewSecurePassword456!"},
        ).status_code
        == 200
    )


def test_logout_revokes_token_and_cookie(client, registered_admin):
    login = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "SecurePassword123!"},
    )
    assert login.status_code == 200, login.text
    assert settings.access_token_cookie_name in login.cookies
    assert "HttpOnly" in login.headers["set-cookie"]
    assert "SameSite=strict" in login.headers["set-cookie"]
    assert client.get("/api/auth/me").status_code == 200

    logout = client.post("/api/auth/logout")
    assert logout.status_code == 204, logout.text
    assert client.get("/api/auth/me").status_code == 401

    bearer_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get("/api/auth/me", headers=bearer_headers).status_code == 401


def test_login_rate_limit(client, registered_admin, monkeypatch):
    monkeypatch.setattr(settings, "login_rate_limit", 2)
    rate_limiter.reset()

    for _ in range(2):
        response = client.post(
            "/api/auth/login",
            json={"email": "admin@example.com", "password": "wrong-password"},
        )
        assert response.status_code == 401

    limited = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "wrong-password"},
    )
    assert limited.status_code == 429
    assert "retry-after" in limited.headers


def test_rate_limit_is_shared_between_instances(monkeypatch):
    monkeypatch.setattr(settings, "login_rate_limit", 1)
    rate_limiter.reset()
    first = RateLimiter()
    second = RateLimiter()

    first.check("login", "shared-client", 1, 60)
    with pytest.raises(HTTPException) as exc:
        second.check("login", "shared-client", 1, 60)
    assert exc.value.status_code == 429
