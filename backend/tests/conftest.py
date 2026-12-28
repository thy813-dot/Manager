import os

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import User
from app.rate_limit import rate_limiter
from app.schemas import UserOut
from app.security import create_access_token, hash_password


@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    rate_limiter.reset()
    yield


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def registered_admin(client):
    with SessionLocal() as db:
        user = User(
            name="Administrador",
            email="admin@example.com",
            password_hash=hash_password("SecurePassword123!"),
            role="admin",
            active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return {
            "access_token": create_access_token(user),
            "user": UserOut.model_validate(user).model_dump(mode="json"),
        }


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
