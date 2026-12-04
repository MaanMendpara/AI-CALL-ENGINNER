from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.incident import Incident
from app.models.patch import Patch
from app.models.validation import Validation
from app.schemas.validation import ValidationResponse
from app.services.validation_service import run_patch_validation

router = APIRouter(prefix="/api/validation", tags=["Validation"])


@router.post("/run/{patch_id}", response_model=ValidationResponse, status_code=status.HTTP_201_CREATED)
def run_validation(patch_id: int, db: Session = Depends(get_db)):
    patch_record = db.query(Patch).filter(Patch.id == patch_id).first()
    if not patch_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patch not found")
    try:
        return run_patch_validation(db, patch_record)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/by-incident/{incident_id}", response_model=list[ValidationResponse])
def list_validations_by_incident(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    return (
        db.query(Validation)
        .filter(Validation.incident_id == incident.id)
        .order_by(Validation.created_at.desc())
        .all()
    )


@router.get("/{validation_id}", response_model=ValidationResponse)
def get_validation(validation_id: int, db: Session = Depends(get_db)):
    val = db.query(Validation).filter(Validation.id == validation_id).first()
    if not val:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Validation not found")
    return val
