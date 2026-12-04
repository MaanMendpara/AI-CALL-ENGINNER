from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.incident import Incident
from app.models.patch import Patch
from app.schemas.patch import PatchResponse
from app.services.gemini_service import GeminiServiceError
from app.services.patch_service import approve_patch, generate_fix_for_incident, reject_patch

router = APIRouter(prefix="/api/fixes", tags=["Fixes"])


@router.post("/generate/{incident_id}", response_model=PatchResponse, status_code=status.HTTP_201_CREATED)
def generate_fix(
    incident_id: str,
    target_file: str = Query("app/db.py"),
    db: Session = Depends(get_db),
):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    try:
        return generate_fix_for_incident(db, incident, target_file=target_file)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except GeminiServiceError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc


@router.get("/by-incident/{incident_id}", response_model=list[PatchResponse])
def list_fixes_by_incident(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")
    return db.query(Patch).filter(Patch.incident_id == incident.id).order_by(Patch.created_at.desc()).all()


@router.get("/{patch_id}", response_model=PatchResponse)
def get_fix(patch_id: int, db: Session = Depends(get_db)):
    patch_record = db.query(Patch).filter(Patch.id == patch_id).first()
    if not patch_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patch not found")
    return patch_record


@router.post("/{patch_id}/approve", response_model=PatchResponse)
def approve_fix(patch_id: int, db: Session = Depends(get_db)):
    patch_record = db.query(Patch).filter(Patch.id == patch_id).first()
    if not patch_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patch not found")
    return approve_patch(db, patch_record)


@router.post("/{patch_id}/reject", response_model=PatchResponse)
def reject_fix(patch_id: int, db: Session = Depends(get_db)):
    patch_record = db.query(Patch).filter(Patch.id == patch_id).first()
    if not patch_record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patch not found")
    return reject_patch(db, patch_record)
