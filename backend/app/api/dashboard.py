import psutil
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.incident import Incident
from app.models.log import LogEntry
from app.schemas.dashboard import ActivityItem, DashboardActivityResponse, DashboardOverviewResponse

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(db: Session = Depends(get_db)):
    total_incidents = db.query(Incident).count()
    resolved_incidents = db.query(Incident).filter(Incident.status == "Resolved").count()
    active_incidents = total_incidents - resolved_incidents
    total_logs = db.query(LogEntry).count()

    cpu = psutil.cpu_percent(interval=None)
    mem = psutil.virtual_memory().percent
    system_status = "Degraded" if active_incidents > 0 else "Healthy"

    return DashboardOverviewResponse(
        system_status=system_status,
        total_incidents=total_incidents,
        active_incidents=active_incidents,
        resolved_incidents=resolved_incidents,
        total_logs=total_logs,
        cpu_usage=round(cpu, 1),
        memory_usage=round(mem, 1),
    )


@router.get("/activity", response_model=DashboardActivityResponse)
def get_dashboard_activity(db: Session = Depends(get_db)):
    recent_incidents = (
        db.query(Incident)
        .order_by(Incident.created_at.desc())
        .limit(10)
        .all()
    )
    items = [
        ActivityItem(
            id=inc.incident_id,
            type="Incident",
            detail=f"{inc.incident_id}: {inc.title}",
            timestamp=inc.detected_at.isoformat(),
            status=inc.status,
        )
        for inc in recent_incidents
    ]
    return DashboardActivityResponse(items=items)
