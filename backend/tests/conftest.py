import os

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app
from app.rate_limit import rate_limiter


@pytest.fixture(autouse=True)
def reset_database():
    rate_limiter.reset()
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def registered_admin(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Administrador",
            "email": "admin@example.com",
            "password": "SecurePassword123!",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture
def auth_headers(registered_admin):
    return {"Authorization": f"Bearer {registered_admin['access_token']}"}


@pytest.fixture
def equipment_payload():
    return {
        "asset_tag": "PAT-001",
        "name": "Bomba de infusão",
        "brand": "Medtronic",
        "model": "Infusomat",
        "serial_number": "SN-12345",
        "location": "UTI",
        "department": "Cuidados intensivos",
        "status": "operational",
        "acquisition_date": "2024-01-15",
        "warranty_expiration": "2026-01-15",
        "notes": "Equipamento de teste",
    }


@pytest.fixture
def equipment(client, auth_headers, equipment_payload):
    response = client.post(
        "/api/equipment", json=equipment_payload, headers=auth_headers
    )
    assert response.status_code == 201, response.text
    return response.json()
