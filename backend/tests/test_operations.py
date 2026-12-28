def test_maintenance_service_order_and_inspection_workflow(
    client, auth_headers, equipment
):
    maintenance_payload = {
        "equipment_id": equipment["id"],
        "type": "preventive",
        "status": "scheduled",
        "scheduled_date": "2026-01-10",
        "performed_date": None,
        "description": "Limpeza, verificação elétrica e teste funcional",
        "cost": "0",
        "notes": None,
    }
    created_maintenance = client.post(
        "/api/maintenances", json=maintenance_payload, headers=auth_headers
    )
    assert created_maintenance.status_code == 201, created_maintenance.text
    maintenance = created_maintenance.json()
    assert maintenance["technician_name"] == "Administrador"

    completed_maintenance = client.put(
        f"/api/maintenances/{maintenance['id']}",
        json={
            **maintenance_payload,
            "status": "completed",
            "performed_date": "2026-01-11",
            "cost": "125.50",
        },
        headers=auth_headers,
    )
    assert completed_maintenance.status_code == 200, completed_maintenance.text
    assert float(completed_maintenance.json()["cost"]) == 125.5

    filtered_maintenance = client.get(
        "/api/maintenances?type=preventive&status=completed",
        headers=auth_headers,
    )
    assert len(filtered_maintenance.json()) == 1

    order_payload = {
        "equipment_id": equipment["id"],
        "priority": "high",
        "status": "open",
        "problem": "O equipamento apresenta falhas de comunicação",
        "solution": None,
    }
    created_order = client.post(
        "/api/service-orders", json=order_payload, headers=auth_headers
    )
    assert created_order.status_code == 201, created_order.text
    order = created_order.json()
    assert order["opened_by"] == "Administrador"
    assert order["closed_at"] is None

    closed_order = client.put(
        f"/api/service-orders/{order['id']}",
        json={
            **order_payload,
            "status": "closed",
            "solution": "Substituição do cabo de comunicação",
        },
        headers=auth_headers,
    )
    assert closed_order.status_code == 200, closed_order.text
    assert closed_order.json()["closed_at"] is not None

    filtered_orders = client.get(
        "/api/service-orders?status=closed", headers=auth_headers
    )
    assert len(filtered_orders.json()) == 1

    invalid_inspection = client.post(
        "/api/inspections",
        json={
            "equipment_id": equipment["id"],
            "inspection_date": "2026-01-12",
            "checklist": {},
            "result": "non_conforming",
            "nonconformities": None,
        },
        headers=auth_headers,
    )
    assert invalid_inspection.status_code == 422

    created_inspection = client.post(
        "/api/inspections",
        json={
            "equipment_id": equipment["id"],
            "inspection_date": "2026-01-12",
            "checklist": {
                "visual_condition": "ok",
                "electrical_safety": "non_conforming",
                "accessories": "ok",
                "functionality": "ok",
                "cleanliness": "ok",
            },
            "result": "non_conforming",
            "nonconformities": "Cabo de alimentação com isolamento danificado",
            "notes": None,
        },
        headers=auth_headers,
    )
    assert created_inspection.status_code == 201, created_inspection.text
    assert created_inspection.json()["inspector_name"] == "Administrador"

    filtered_inspections = client.get(
        f"/api/inspections?equipment_id={equipment['id']}&result=non_conforming",
        headers=auth_headers,
    )
    assert len(filtered_inspections.json()) == 1


def test_related_records_require_existing_equipment(client, auth_headers, equipment):
    response = client.post(
        "/api/maintenances",
        json={
            "equipment_id": 999,
            "type": "corrective",
            "status": "scheduled",
            "scheduled_date": "2026-01-10",
            "description": "Manutenção",
            "cost": 0,
        },
        headers=auth_headers,
    )
    assert response.status_code == 404


def test_actor_fields_are_rejected_from_client(client, auth_headers, equipment):
    response = client.post(
        "/api/service-orders",
        json={
            "equipment_id": equipment["id"],
            "priority": "medium",
            "status": "open",
            "problem": "Teste de autoria",
            "opened_by": "Autor falsificado",
        },
        headers=auth_headers,
    )
    assert response.status_code == 422
