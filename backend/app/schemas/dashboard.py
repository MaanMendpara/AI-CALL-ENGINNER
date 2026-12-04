from pydantic import BaseModel


class DashboardOverviewResponse(BaseModel):
    system_status: str
    total_incidents: int
    active_incidents: int
    resolved_incidents: int
    total_logs: int
    cpu_usage: float | None = None
    memory_usage: float | None = None


class ActivityItem(BaseModel):
    id: str
    type: str
    detail: str
    timestamp: str
    status: str


class DashboardActivityResponse(BaseModel):
    items: list[ActivityItem]
