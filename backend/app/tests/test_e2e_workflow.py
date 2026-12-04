from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.config import settings
from app.database import init_db
from app.main import app
from app.services.gemini_service import InvestigationAIResult, PatchAIResult


def test_full_autonomous_sre_workflow():
    init_db()
    client = TestClient(app)

    # 1. Upload sample failure log
    sample_log = Path(__file__).resolve().parents[3] / "sample-logs" / "demo-orders-failure.log"
    res = client.post(
        "/api/logs/upload",
        files={"file": ("demo-orders-failure.log", sample_log.read_bytes(), "text/plain")},
        data={"service_name": "demo-orders-api"},
    )
    assert res.status_code == 201
    assert res.json()["entries_ingested"] >= 5

    # 2. Verify incident was automatically detected
    incidents = client.get("/api/incidents", params={"q": "demo-orders-api"}).json()
    assert len(incidents) >= 1
    inc_id = incidents[0]["incident_id"]

    # 3. Run AI Investigation
    fake_inv = InvestigationAIResult(
        summary="DB timeout in POST /api/orders.",
        symptoms=["HTTP 500 on POST /api/orders"],
        root_cause="Unhandled TimeoutError in demo-app/app/db.py",
        evidence=["db.py line 19"],
        affected_component="demo-app/app/db.py",
        impact="Order creation fails",
        recommended_solution="Handle timeout gracefully",
        confidence="High (0.9)",
        missing_information=[],
        next_actions=["Generate patch"],
    )
    with patch("app.services.investigation_service.gemini_service.analyze_incident", return_value=fake_inv):
        inv_res = client.post(f"/api/ai/investigate/{inc_id}")
        assert inv_res.status_code == 200

    # 4. Generate Code Fix
    orig_db = (Path(settings.demo_app_dir).resolve() / "app/db.py").read_text(encoding="utf-8")
    fake_patch = PatchAIResult(
        explanation="Safe DB query handling",
        proposed_code=orig_db,
        potential_risks=[],
        validation_recommendations=[],
    )
    with patch("app.services.patch_service.gemini_service.generate_patch", return_value=fake_patch):
        fix_res = client.post(f"/api/fixes/generate/{inc_id}")
        assert fix_res.status_code == 201
        patch_id = fix_res.json()["id"]

    # 5. Approve Patch
    app_res = client.post(f"/api/fixes/{patch_id}/approve")
    assert app_res.status_code == 200
    assert app_res.json()["status"] == "Approved"

    # 6. Run Isolated Validation
    val_res = client.post(f"/api/validation/run/{patch_id}")
    assert val_res.status_code == 201
    assert val_res.json()["status"] == "PASSED"

    # 7. Verify Incident Report
    rep_res = client.get(f"/api/reports/incidents/{inc_id}")
    assert rep_res.status_code == 200
    report = rep_res.json()
    assert report["incident"]["status"] == "Resolved"
    assert report["validation"]["status"] == "PASSED"
    assert len(report["timeline"]) >= 4
