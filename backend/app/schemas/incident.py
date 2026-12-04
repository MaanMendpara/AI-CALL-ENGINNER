from datetime import datetime
from pydantic import BaseModel, ConfigDict


class IncidentCreate(BaseModel):
    title: str
    description: str = ""
    severity: str = "Medium"
    service_name: str = "demo-app"
    error_type: str = "ApplicationError"


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: str
    title: str
    description: str
    severity: str
    service_name: str
    error_type: str
    status: str
    detected_at: datetime
    resolved_at: datetime | None = None
    root_cause: str | None = None
    created_at: datetime
