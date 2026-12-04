import os

SIMULATE_DB_TIMEOUT = os.getenv("SIMULATE_DB_TIMEOUT", "false").lower() == "true"
SIMULATE_DB_UNAVAILABLE = os.getenv("SIMULATE_DB_UNAVAILABLE", "false").lower() == "true"

PRODUCTS = [
    {"id": 1, "name": "Cloud Server XL", "price": 120.0},
    {"id": 2, "name": "Managed Postgres", "price": 85.0},
    {"id": 3, "name": "Edge Load Balancer", "price": 45.0},
]


def list_products() -> list[dict]:
    return PRODUCTS


def execute_order_query(product_id: int, quantity: int) -> dict:
    if SIMULATE_DB_UNAVAILABLE:
        raise ConnectionError("Database unavailable: connection refused")
    if SIMULATE_DB_TIMEOUT:
        raise TimeoutError("DB connection timed out after 2.0s")
    return {
        "order_id": 1001,
        "product_id": product_id,
        "quantity": quantity,
        "status": "confirmed",
    }
