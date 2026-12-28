def test_equipment_pagination_and_limits(client, auth_headers, equipment_payload):
    for index in range(3):
        response = client.post(
            "/api/equipment",
            json={
                **equipment_payload,
                "asset_tag": f"PAT-{index}",
                "name": f"Equipamento {index}",
            },
            headers=auth_headers,
        )
        assert response.status_code == 201, response.text

    page = client.get("/api/equipment?limit=1&offset=1", headers=auth_headers)
    assert page.status_code == 200
    assert len(page.json()) == 1
    assert page.json()[0]["name"] == "Equipamento 1"

    assert client.get("/api/equipment?limit=0", headers=auth_headers).status_code == 422
    assert (
        client.get("/api/equipment?limit=201", headers=auth_headers).status_code == 422
    )
