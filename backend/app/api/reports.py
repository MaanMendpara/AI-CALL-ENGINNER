from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.incident import Incident
from app.models.investigation import Investigation
from app.models.patch import Patch
from app.models.validation import Validation

router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("/incidents/{incident_id}")
def get_incident_report(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")

    investigation = (
        db.query(Investigation)
        .filter(Investigation.incident_id == incident.id)
        .order_by(Investigation.created_at.desc())
        .first()
    )
    patch = (
        db.query(Patch)
        .filter(Patch.incident_id == incident.id)
        .order_by(Patch.created_at.desc())
        .first()
    )
    validation = (
        db.query(Validation)
        .filter(Validation.incident_id == incident.id)
        .order_by(Validation.created_at.desc())
        .first()
    )

    timeline = [{"time": incident.detected_at.isoformat(), "event": f"Incident {incident.incident_id} detected"}]
    if investigation:
        timeline.append({"time": investigation.created_at.isoformat(), "event": "AI root-cause investigation completed"})
    if patch:
        timeline.append({"time": patch.created_at.isoformat(), "event": f"Patch #{patch.id} ({patch.status}) for {patch.file_path}"})
    if validation:
        timeline.append({"time": validation.created_at.isoformat(), "event": f"Validation {validation.status} ({validation.tests_passed} passed, {validation.tests_failed} failed)"})
    if incident.resolved_at:
        timeline.append({"time": incident.resolved_at.isoformat(), "event": "Incident marked Resolved"})

    return {
        "incident": {
            "incident_id": incident.incident_id,
            "title": incident.title,
            "description": incident.description,
            "severity": incident.severity,
            "service_name": incident.service_name,
            "error_type": incident.error_type,
            "status": incident.status,
            "root_cause": incident.root_cause,
            "detected_at": incident.detected_at.isoformat(),
            "resolved_at": incident.resolved_at.isoformat() if incident.resolved_at else None,
        },
        "investigation": {
            "summary": investigation.summary,
            "root_cause": investigation.root_cause,
            "affected_component": investigation.affected_component,
            "confidence": investigation.confidence,
        } if investigation else None,
        "patch": {
            "id": patch.id,
            "file_path": patch.file_path,
            "status": patch.status,
            "explanation": patch.explanation,
        } if patch else None,
        "validation": {
            "id": validation.id,
            "status": validation.status,
            "tests_passed": validation.tests_passed,
            "tests_failed": validation.tests_failed,
            "execution_time": validation.execution_time,
            "health_check_status": validation.health_check_status,
        } if validation else None,
        "timeline": timeline,
    }
