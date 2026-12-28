from app.config import settings
from app.rate_limit import rate_limiter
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


def test_password_and_email_policy(client):
    weak_password = client.post(
        "/api/auth/register",
        json={
            "name": "Administrador",
            "email": "admin@example.com",
            "password": "weak",
        },
    )
    assert weak_password.status_code == 422

    invalid_email = client.post(
        "/api/auth/register",
        json={
            "name": "Administrador",
            "email": "not-an-email",
            "password": "SecurePassword123!",
        },
    )
    assert invalid_email.status_code == 422

    password_without_number = client.post(
        "/api/auth/register",
        json={
            "name": "Administrador",
            "email": "admin@example.com",
            "password": "OnlyLettersHere",
        },
    )
    assert password_without_number.status_code == 422


def test_password_change_revokes_previous_token(client, registered_admin):
    old_token = registered_admin["access_token"]
    payload = decode_access_token(old_token)
    assert payload["sub"] == str(registered_admin["user"]["id"])
    assert payload["type"] == "access"
    assert payload["iss"] == "clinical-engineering-api"
    assert payload["aud"] == "clinical-engineering-web"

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
