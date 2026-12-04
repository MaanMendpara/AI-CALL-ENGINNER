from unittest.mock import patch
from fastapi.testclient import TestClient

from app.config import settings
from app.database import init_db
from app.main import app
from app.services.gemini_service import InvestigationAIResult


def test_investigation_requires_api_key():
    init_db()
    client = TestClient(app)
    inc = client.post(
        "/api/incidents",
        json={"title": "Test DB Timeout", "service_name": "demo-orders-api", "error_type": "DatabaseTimeout"},
    ).json()

    orig_key = settings.gemini_api_key
    settings.gemini_api_key = ""
    try:
        res = client.post(f"/api/ai/investigate/{inc['incident_id']}")
        assert res.status_code == 503
        assert "GEMINI_API_KEY" in res.json()["detail"]
    finally:
        settings.gemini_api_key = orig_key


def test_investigation_stores_structured_result():
    init_db()
    client = TestClient(app)
    inc = client.post(
        "/api/incidents",
        json={"title": "Mocked Gemini Test", "service_name": "demo-orders-api", "error_type": "DatabaseTimeout"},
    ).json()

    fake_result = InvestigationAIResult(
        summary="DB timeout in orders endpoint.",
        symptoms=["HTTP 500 on POST /api/orders"],
        root_cause="Unhandled TimeoutError in demo-app/app/db.py",
        evidence=["db.py line 19"],
        affected_component="demo-app/app/db.py",
        impact="Orders fail",
        recommended_solution="Add retry/fallback",
        confidence="High (0.9)",
        missing_information=[],
        next_actions=["Generate patch"],
    )

    with patch("app.services.investigation_service.gemini_service.analyze_incident", return_value=fake_result):
        res = client.post(f"/api/ai/investigate/{inc['incident_id']}")
        assert res.status_code == 200
        data = res.json()
        assert data["root_cause"] == "Unhandled TimeoutError in demo-app/app/db.py"
