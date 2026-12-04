from datetime import datetime
from pydantic import BaseModel, ConfigDict


class PatchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int
    investigation_id: int
    file_path: str
    original_code: str
    proposed_code: str
    patch_diff: str
    explanation: str
    status: str
    created_at: datetime
    approved_at: datetime | None = None
