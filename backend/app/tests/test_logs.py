from fastapi.testclient import TestClient

from app.database import init_db
from app.main import app


def test_upload_and_search_logs():
    init_db()
    client = TestClient(app)

    sample = (
        "2026-12-04 00:54:12,401 [INFO] demo-orders-api: GET /health 200 OK\n"
        "2026-12-04 00:54:22,114 [ERROR] demo-orders-api: POST /api/orders failed with HTTP 500\n"
        "Traceback (most recent call last):\n"
        "  File \"demo-app/app/db.py\", line 41, in execute_order_query\n"
        "    raise TimeoutError(\"DB connection timed out\")\n"
        "unstructured malformed line\n"
    )

    res = client.post(
        "/api/logs/upload",
        files={"file": ("test.log", sample.encode("utf-8"), "text/plain")},
        data={"service_name": "demo-orders-api"},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["entries_ingested"] == 3
    assert body["error_count"] == 1

    search = client.get("/api/logs/search", params={"q": "TimeoutError", "level": "ERROR", "service": "demo-orders-api"})
    assert search.status_code == 200
    items = search.json()
    assert len(items) >= 1
    assert any("Traceback" in item["raw_log"] for item in items)


def test_reject_invalid_extension():
    init_db()
    client = TestClient(app)
    res = client.post(
        "/api/logs/upload",
        files={"file": ("bad.exe", b"binary", "application/octet-stream")},
    )
    assert res.status_code == 400
