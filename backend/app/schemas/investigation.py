from datetime import datetime
from pydantic import BaseModel, ConfigDict


class InvestigationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int
    summary: str
    symptoms: str
    root_cause: str
    evidence: str
    affected_component: str
    recommendations: str
    confidence: str
    ai_model: str
    created_at: datetime
