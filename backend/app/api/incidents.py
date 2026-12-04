from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.incident import Incident
from app.schemas.incident import IncidentCreate, IncidentResponse
from app.services.incident_detector import _next_incident_id

router = APIRouter(prefix="/api/incidents", tags=["Incidents"])


class IncidentUpdate(BaseModel):
    status: str | None = None
    severity: str | None = None
    root_cause: str | None = None


@router.get("", response_model=list[IncidentResponse])
def list_incidents(
    q: str = Query(""),
    severity: str | None = Query(None),
    status_filter: str | None = Query(None, alias="status"),
    db: Session = Depends(get_db),
):
    query = db.query(Incident)
    if severity and severity != "ALL":
        query = query.filter(Incident.severity == severity)
    if status_filter and status_filter != "ALL":
        query = query.filter(Incident.status == status_filter)
    if q.strip():
        pat = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Incident.incident_id.ilike(pat),
                Incident.title.ilike(pat),
                Incident.service_name.ilike(pat),
            )
        )
    return query.order_by(Incident.detected_at.desc(), Incident.id.desc()).all()


@router.post("", response_model=IncidentResponse, status_code=status.HTTP_201_CREATED)
def create_incident(payload: IncidentCreate, db: Session = Depends(get_db)):
    inc = Incident(
        incident_id=_next_incident_id(db),
        title=payload.title,
        description=payload.description,
        severity=payload.severity,
        service_name=payload.service_name,
        error_type=payload.error_type,
        status="Detected",
        detected_at=datetime.now(timezone.utc),
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)
    return inc


@router.get("/{incident_id}", response_model=IncidentResponse)
def get_incident(incident_id: str, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    return inc


@router.patch("/{incident_id}", response_model=IncidentResponse)
def update_incident(incident_id: str, payload: IncidentUpdate, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    if payload.status is not None:
        inc.status = payload.status
        if payload.status == "Resolved" and inc.resolved_at is None:
            inc.resolved_at = datetime.now(timezone.utc)
    if payload.severity is not None:
        inc.severity = payload.severity
    if payload.root_cause is not None:
        inc.root_cause = payload.root_cause
    db.commit()
    db.refresh(inc)
    return inc
