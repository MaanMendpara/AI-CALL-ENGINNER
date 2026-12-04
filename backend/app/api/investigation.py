from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.incident import Incident
from app.models.investigation import Investigation
from app.schemas.investigation import InvestigationResponse
from app.services.gemini_service import GeminiServiceError
from app.services.investigation_service import run_investigation

router = APIRouter(prefix="/api/ai", tags=["AI Investigation"])


@router.post("/investigate/{incident_id}", response_model=InvestigationResponse)
def investigate_incident(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    try:
        return run_investigation(db, incident)
    except GeminiServiceError as exc:
        incident.status = "Needs Human Review"
        db.commit()
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.get("/investigation/{investigation_id}", response_model=InvestigationResponse)
def get_investigation(investigation_id: int, db: Session = Depends(get_db)):
    inv = db.query(Investigation).filter(Investigation.id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Investigation not found")
    return inv


@router.get("/investigations/by-incident/{incident_id}", response_model=list[InvestigationResponse])
def list_investigations_for_incident(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    return (
        db.query(Investigation)
        .filter(Investigation.incident_id == incident.id)
        .order_by(Investigation.created_at.desc())
        .all()
    )
