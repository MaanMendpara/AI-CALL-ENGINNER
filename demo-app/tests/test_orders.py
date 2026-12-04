from fastapi.testclient import TestClient

from app import db
from app.main import app


def test_health_check():
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_list_products():
    client = TestClient(app)
    res = client.get("/api/products")
    assert res.status_code == 200
    assert len(res.json()["products"]) >= 1


def test_create_order_success():
    db.SIMULATE_DB_TIMEOUT = False
    db.SIMULATE_DB_UNAVAILABLE = False
    client = TestClient(app)
    res = client.post("/api/orders", json={"product_id": 1, "quantity": 2})
    assert res.status_code == 200
    assert res.json()["status"] == "confirmed"


def test_invalid_quantity_rejected():
    client = TestClient(app)
    res = client.post("/api/orders", json={"product_id": 1, "quantity": 0})
    assert res.status_code == 400
