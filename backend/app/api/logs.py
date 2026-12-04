from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.log import LogEntry
from app.schemas.log import LogEntryResponse, LogUploadResponse
from app.services.incident_detector import detect_from_logs
from app.services.log_processor import ALLOWED_EXTENSIONS, parse_log_content

router = APIRouter(prefix="/api/logs", tags=["Logs"])


@router.post("/upload", response_model=LogUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_log_file(
    file: UploadFile = File(...),
    service_name: str = Form("demo-orders-api"),
    db: Session = Depends(get_db),
):
    filename = file.filename or "uploaded.log"
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Only .log and .txt files are allowed.",
        )

    raw_bytes = await file.read()
    max_bytes = settings.log_upload_max_mb * 1024 * 1024
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.log_upload_max_mb} MB.",
        )

    text = raw_bytes.decode("utf-8", errors="replace")
    parsed = parse_log_content(text, default_service=service_name)

    error_count = 0
    warning_count = 0
    created_logs: list[LogEntry] = []
    for item in parsed:
        if item.log_level == "ERROR":
            error_count += 1
        elif item.log_level == "WARNING":
            warning_count += 1
        entry = LogEntry(
            timestamp=item.timestamp,
            log_level=item.log_level,
            service_name=item.service_name,
            message=item.message,
            raw_log=item.raw_log,
        )
        db.add(entry)
        created_logs.append(entry)

    db.commit()
    for entry in created_logs:
        db.refresh(entry)
    detect_from_logs(db, created_logs)
    return LogUploadResponse(
        filename=filename,
        entries_ingested=len(parsed),
        error_count=error_count,
        warning_count=warning_count,
    )


@router.get("/search", response_model=list[LogEntryResponse])
def search_logs(
    q: str = Query("", description="Keyword to search in message or raw_log"),
    level: str | None = Query(None, description="Filter by log level"),
    service: str | None = Query(None, description="Filter by service name"),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    query = db.query(LogEntry)
    if level and level.upper() != "ALL":
        query = query.filter(LogEntry.log_level == level.upper())
    if service:
        query = query.filter(LogEntry.service_name == service)
    if q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(LogEntry.message.ilike(pattern), LogEntry.raw_log.ilike(pattern))
        )
    return query.order_by(LogEntry.timestamp.desc(), LogEntry.id.desc()).limit(limit).all()


@router.get("", response_model=list[LogEntryResponse])
def list_logs(
    level: str | None = Query(None),
    service: str | None = Query(None),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    query = db.query(LogEntry)
    if level and level.upper() != "ALL":
        query = query.filter(LogEntry.log_level == level.upper())
    if service:
        query = query.filter(LogEntry.service_name == service)
    return query.order_by(LogEntry.timestamp.desc(), LogEntry.id.desc()).limit(limit).all()


@router.get("/{log_id}", response_model=LogEntryResponse)
def get_log_entry(log_id: int, db: Session = Depends(get_db)):
    entry = db.query(LogEntry).filter(LogEntry.id == log_id).first()
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Log entry not found")
    return entry
