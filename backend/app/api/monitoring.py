from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.services.incident_detector import detect_from_metrics
from app.services.monitoring_service import check_demo_app_health, get_host_metrics

router = APIRouter(prefix="/api/monitoring", tags=["Monitoring"])


@router.get("/metrics")
def get_monitoring_metrics(db: Session = Depends(get_db)):
    host = get_host_metrics()
    app_health = check_demo_app_health()
    detect_from_metrics(db, host, app_health)
    return {
        "host": host,
        "application": app_health,
        "thresholds": {
            "cpu_percent": settings.cpu_threshold_percent,
            "memory_percent": settings.memory_threshold_percent,
            "response_time_ms": settings.response_time_threshold_ms,
        },
    }


@router.get("/health")
def get_monitored_health():
    return check_demo_app_health()


@router.get("/services")
def get_monitored_services():
    app_health = check_demo_app_health()
    return {
        "services": [
            {
                "name": "host-psutil-agent",
                "type": "Host Monitor",
                "status": "Healthy",
                "latency_ms": 1.0,
            },
            {
                "name": app_health["service"],
                "type": "Application",
                "status": app_health["status"],
                "latency_ms": app_health["response_time_ms"],
            },
        ]
    }
