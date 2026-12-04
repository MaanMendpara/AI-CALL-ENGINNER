from datetime import datetime
from pydantic import BaseModel, ConfigDict


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int
    patch_id: int
    status: str
    tests_passed: int
    tests_failed: int
    execution_time: float
    stdout: str
    stderr: str
    exit_code: int
    health_check_status: str
    created_at: datetime
