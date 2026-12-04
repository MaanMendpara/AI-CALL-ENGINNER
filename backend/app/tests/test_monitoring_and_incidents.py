from fastapi.testclient import TestClient

from app.database import init_db
from app.main import app


def test_monitoring_metrics_endpoint():
    init_db()
    client = TestClient(app)
    res = client.get("/api/monitoring/metrics")
    assert res.status_code == 200
    data = res.json()
    assert "host" in data
    assert data["host"]["cpu_percent"] >= 0
    assert data["host"]["memory_percent"] > 0
    assert "application" in data


def test_incident_detection_and_deduplication():
    init_db()
    client = TestClient(app)

    logs_payload = (
        "2026-12-04 00:54:22,114 [ERROR] svc-a: TimeoutError: DB connection timed out\n"
        "2026-12-04 00:54:25,008 [ERROR] svc-a: TimeoutError: DB connection timed out\n"
        "2026-12-04 00:55:01,000 [ERROR] svc-b: KeyError exception in handler\n"
    )
    up = client.post(
        "/api/logs/upload",
        files={"file": ("det.log", logs_payload.encode("utf-8"), "text/plain")},
    )
    assert up.status_code == 201

    inc_res = client.get("/api/incidents")
    assert inc_res.status_code == 200
    incidents = inc_res.json()
    types = {(i["service_name"], i["error_type"]) for i in incidents}
    assert ("svc-a", "DatabaseTimeout") in types
    assert ("svc-b", "ApplicationException") in types
