from unittest.mock import patch
from fastapi.testclient import TestClient

from app.database import init_db
from app.main import app
from app.services.gemini_service import InvestigationAIResult, PatchAIResult


def test_generate_approve_and_reject_patch():
    init_db()
    client = TestClient(app)

    inc = client.post(
        "/api/incidents",
        json={"title": "Patch Test", "service_name": "demo-orders-api", "error_type": "DatabaseTimeout"},
    ).json()

    fake_inv = InvestigationAIResult(
        summary="Timeout",
        symptoms=["500"],
        root_cause="Unhandled TimeoutError",
        evidence=["db.py"],
        affected_component="demo-app/app/db.py",
        impact="Orders fail",
        recommended_solution="Handle timeout",
        confidence="High",
        missing_information=[],
        next_actions=[],
    )
    with patch("app.services.investigation_service.gemini_service.analyze_incident", return_value=fake_inv):
        inv_res = client.post(f"/api/ai/investigate/{inc['incident_id']}")
        assert inv_res.status_code == 200

    fake_patch = PatchAIResult(
        explanation="Added safe fallback",
        proposed_code="def execute_order_query(product_id: int, quantity: int) -> dict:\n    return {'order_id': 1, 'status': 'confirmed'}\n",
        potential_risks=[],
        validation_recommendations=[],
    )
    with patch("app.services.patch_service.gemini_service.generate_patch", return_value=fake_patch):
        gen = client.post(f"/api/fixes/generate/{inc['incident_id']}")
        assert gen.status_code == 201
        p = gen.json()
        assert p["status"] == "Pending"

        app_res = client.post(f"/api/fixes/{p['id']}/approve")
        assert app_res.status_code == 200
        assert app_res.json()["status"] == "Approved"

        rej_res = client.post(f"/api/fixes/{p['id']}/reject")
        assert rej_res.status_code == 200
        assert rej_res.json()["status"] == "Rejected"


def test_allowlist_blocks_arbitrary_path():
    init_db()
    client = TestClient(app)
    inc = client.post(
        "/api/incidents",
        json={"title": "Traversal Test", "service_name": "demo-orders-api", "error_type": "DatabaseTimeout"},
    ).json()

    fake_inv = InvestigationAIResult(
        summary="x",
        symptoms=[],
        root_cause="x",
        evidence=[],
        affected_component="x",
        impact="x",
        recommended_solution="x",
        confidence="High",
        missing_information=[],
        next_actions=[],
    )
    with patch("app.services.investigation_service.gemini_service.analyze_incident", return_value=fake_inv):
        client.post(f"/api/ai/investigate/{inc['incident_id']}")

    res = client.post(f"/api/fixes/generate/{inc['incident_id']}", params={"target_file": "../../etc/passwd"})
    assert res.status_code == 400
