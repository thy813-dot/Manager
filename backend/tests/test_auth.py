def test_first_user_setup_and_login(client):
    status = client.get("/api/auth/status")
    assert status.status_code == 200
    assert status.json() == {"needs_setup": True}

    registration = client.post(
        "/api/auth/register",
        json={
            "name": "Administrador",
            "email": "admin@example.com",
            "password": "SecurePassword123!",
        },
    )
    assert registration.status_code == 201, registration.text
    token = registration.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    assert client.get("/api/auth/status").json() == {"needs_setup": False}
    assert client.get("/api/auth/me", headers=headers).json()["role"] == "admin"
    assert (
        client.post(
            "/api/auth/register",
            json={
                "name": "Outro",
                "email": "outro@example.com",
                "password": "SecurePassword123!",
            },
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "admin@example.com", "password": "wrong-password"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "admin@example.com", "password": "SecurePassword123!"},
        ).status_code
        == 200
    )


def test_protected_endpoints_require_authentication(client):
    assert client.get("/api/equipment").status_code == 401
    assert client.get("/api/maintenances").status_code == 401
    assert client.get("/api/service-orders").status_code == 401
    assert client.get("/api/inspections").status_code == 401


def test_user_administration(client, registered_admin, auth_headers):
    response = client.post(
        "/api/users",
        headers=auth_headers,
        json={
            "name": "Técnico",
            "email": "tecnico@example.com",
            "password": "SecurePassword123!",
            "role": "technician",
        },
    )
    assert response.status_code == 201, response.text
    assert response.json()["role"] == "technician"

    login = client.post(
        "/api/auth/login",
        json={"email": "tecnico@example.com", "password": "SecurePassword123!"},
    )
    technician_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get("/api/users", headers=technician_headers).status_code == 403

    users = client.get("/api/users", headers=auth_headers)
    assert users.status_code == 200
    assert len(users.json()) == 2
    assert registered_admin["user"]["email"] == "admin@example.com"
