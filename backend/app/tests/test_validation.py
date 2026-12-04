from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.config import settings
from app.database import init_db
from app.main import app
from app.services.gemini_service import InvestigationAIResult, PatchAIResult


def _create_approved_patch(client: TestClient, proposed_code: str) -> tuple[str, int]:
    inc = client.post(
        "/api/incidents",
        json={"title": "Validation Test", "service_name": "demo-orders-api", "error_type": "DatabaseTimeout"},
    ).json()

    fake_inv = InvestigationAIResult(
        summary="Timeout",
        symptoms=["500"],
        root_cause="TimeoutError",
        evidence=["db.py"],
        affected_component="demo-app/app/db.py",
        impact="Orders fail",
        recommended_solution="Fix db.py",
        confidence="High",
        missing_information=[],
        next_actions=[],
    )
    with patch("app.services.investigation_service.gemini_service.analyze_incident", return_value=fake_inv):
        client.post(f"/api/ai/investigate/{inc['incident_id']}")

    fake_patch = PatchAIResult(
        explanation="Test patch",
        proposed_code=proposed_code,
        potential_risks=[],
        validation_recommendations=[],
    )
    with patch("app.services.patch_service.gemini_service.generate_patch", return_value=fake_patch):
        p = client.post(f"/api/fixes/generate/{inc['incident_id']}").json()

    client.post(f"/api/fixes/{p['id']}/approve")
    return inc["incident_id"], p["id"]


def test_validation_passes_in_isolated_copy():
    init_db()
    client = TestClient(app)
    orig_db = (Path(settings.demo_app_dir).resolve() / "app/db.py").read_text(encoding="utf-8")

    inc_id, patch_id = _create_approved_patch(client, orig_db)
    res = client.post(f"/api/validation/run/{patch_id}")
    assert res.status_code == 201
    val = res.json()
    assert val["status"] == "PASSED"
    assert val["tests_passed"] >= 4
    assert val["tests_failed"] == 0

    inc_after = client.get(f"/api/incidents/{inc_id}").json()
    assert inc_after["status"] == "Resolved"


def test_validation_fails_on_broken_patch_and_preserves_original():
    init_db()
    client = TestClient(app)
    db_path = Path(settings.demo_app_dir).resolve() / "app/db.py"
    orig_db = db_path.read_text(encoding="utf-8")

    broken_code = "def list_products():\n    raise RuntimeError('broken')\n"
    inc_id, patch_id = _create_approved_patch(client, broken_code)
    res = client.post(f"/api/validation/run/{patch_id}")
    assert res.status_code == 201
    val = res.json()
    assert val["status"] == "FAILED"
    assert db_path.read_text(encoding="utf-8") == orig_db

    inc_after = client.get(f"/api/incidents/{inc_id}").json()
    assert inc_after["status"] == "Failed"
