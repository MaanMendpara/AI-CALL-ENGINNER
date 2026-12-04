from datetime import datetime
from pydantic import BaseModel, ConfigDict


class LogEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int | None = None
    timestamp: datetime
    log_level: str
    service_name: str
    message: str
    raw_log: str
    created_at: datetime


class LogUploadResponse(BaseModel):
    filename: str
    entries_ingested: int
    error_count: int
    warning_count: int
