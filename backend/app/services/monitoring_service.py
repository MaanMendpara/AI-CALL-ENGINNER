from datetime import datetime, timezone
import time
import httpx
import psutil

from app.config import settings


def get_host_metrics() -> dict:
    mem = psutil.virtual_memory()
    return {
        "cpu_percent": round(psutil.cpu_percent(interval=0.1), 1),
        "memory_percent": round(mem.percent, 1),
        "available_memory_mb": round(mem.available / (1024 * 1024), 1),
        "total_memory_mb": round(mem.total / (1024 * 1024), 1),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


def check_demo_app_health() -> dict:
    url = f"{settings.demo_app_url.rstrip('/')}/health"
    start = time.perf_counter()
    try:
        with httpx.Client(timeout=2.0) as client:
            res = client.get(url)
        elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
        if res.status_code == 200:
            payload = res.json()
            return {
                "service": "demo-orders-api",
                "status": "Healthy",
                "http_status": res.status_code,
                "response_time_ms": elapsed_ms,
                "uptime_seconds": payload.get("uptime_seconds"),
                "url": url,
            }
        return {
            "service": "demo-orders-api",
            "status": "Degraded",
            "http_status": res.status_code,
            "response_time_ms": elapsed_ms,
            "uptime_seconds": None,
            "url": url,
        }
    except Exception as exc:
        elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
        return {
            "service": "demo-orders-api",
            "status": "Disconnected",
            "http_status": None,
            "response_time_ms": elapsed_ms,
            "uptime_seconds": None,
            "url": url,
            "error": str(exc),
        }
