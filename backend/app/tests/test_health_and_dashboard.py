from fastapi.testclient import TestClient

from app.database import init_db
from app.main import app


def test_health_endpoint():
    init_db()
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["service"] == "NIGHTWATCH AI"


def test_dashboard_overview_and_activity():
    init_db()
    client = TestClient(app)

    overview = client.get("/api/dashboard/overview")
    assert overview.status_code == 200
    body = overview.json()
    assert "system_status" in body
    assert "total_incidents" in body
    assert "cpu_usage" in body
    assert "memory_usage" in body

    activity = client.get("/api/dashboard/activity")
    assert activity.status_code == 200
    assert "items" in activity.json()
