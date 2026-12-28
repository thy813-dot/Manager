def test_equipment_crud_and_filters(client, auth_headers, equipment_payload):
    created = client.post(
        "/api/equipment", json=equipment_payload, headers=auth_headers
    )
    assert created.status_code == 201, created.text
    equipment = created.json()

    search = client.get("/api/equipment?search=infus", headers=auth_headers)
    assert search.status_code == 200
    assert len(search.json()) == 1

    updated_payload = {
        **equipment_payload,
        "name": "Bomba de infusão atualizada",
        "status": "maintenance",
        "location": "Centro cirúrgico",
    }
    updated = client.put(
        f"/api/equipment/{equipment['id']}", json=updated_payload, headers=auth_headers
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["status"] == "maintenance"
    assert updated.json()["location"] == "Centro cirúrgico"

    filtered = client.get("/api/equipment?status=maintenance", headers=auth_headers)
    assert len(filtered.json()) == 1
    assert filtered.json()[0]["id"] == equipment["id"]

    detail = client.get(f"/api/equipment/{equipment['id']}", headers=auth_headers)
    assert detail.status_code == 200
    assert detail.json()["name"] == "Bomba de infusão atualizada"


def test_duplicate_asset_tag_returns_conflict(
    client, auth_headers, equipment, equipment_payload
):
    duplicate = client.post(
        "/api/equipment",
        json={**equipment_payload, "name": "Outro equipamento"},
        headers=auth_headers,
    )
    assert duplicate.status_code == 409


def test_equipment_validation(client, auth_headers, equipment_payload):
    invalid = client.post(
        "/api/equipment",
        json={**equipment_payload, "name": ""},
        headers=auth_headers,
    )
    assert invalid.status_code == 422
