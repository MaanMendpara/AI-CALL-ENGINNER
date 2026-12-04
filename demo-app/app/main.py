import logging
import time
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from app import db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] demo-orders-api: %(message)s",
)
logger = logging.getLogger("demo-orders-api")

app = FastAPI(title="Demo Orders Service", version="0.1.0")
START_TIME = time.time()
FAULT_STATE = {"slow_ms": 0}


class OrderRequest(BaseModel):
    product_id: int
    quantity: int = 1


class FaultConfig(BaseModel):
    db_timeout: bool = False
    db_unavailable: bool = False
    slow_ms: int = 0


@app.get("/health")
def health():
    if FAULT_STATE["slow_ms"] > 0:
        time.sleep(FAULT_STATE["slow_ms"] / 1000.0)
    return {
        "status": "ok",
        "service": "demo-orders-api",
        "uptime_seconds": round(time.time() - START_TIME, 1),
    }


@app.get("/api/products")
def get_products():
    if FAULT_STATE["slow_ms"] > 0:
        time.sleep(FAULT_STATE["slow_ms"] / 1000.0)
    logger.info("GET /api/products 200 OK")
    return {"products": db.list_products()}


@app.post("/api/orders")
def create_order(payload: OrderRequest):
    if payload.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be positive")
    try:
        result = db.execute_order_query(payload.product_id, payload.quantity)
        logger.info("POST /api/orders 201 Created product_id=%s", payload.product_id)
        return result
    except Exception as exc:
        logger.exception("POST /api/orders failed with HTTP 500: %s", exc)
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/simulate/fault")
def configure_fault(cfg: FaultConfig):
    db.SIMULATE_DB_TIMEOUT = cfg.db_timeout
    db.SIMULATE_DB_UNAVAILABLE = cfg.db_unavailable
    FAULT_STATE["slow_ms"] = cfg.slow_ms
    return {
        "db_timeout": db.SIMULATE_DB_TIMEOUT,
        "db_unavailable": db.SIMULATE_DB_UNAVAILABLE,
        "slow_ms": FAULT_STATE["slow_ms"],
    }
