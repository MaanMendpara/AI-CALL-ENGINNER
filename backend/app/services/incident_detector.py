from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.config import settings
from app.models.incident import Incident
from app.models.log import LogEntry


def _next_incident_id(db: Session) -> str:
    count = db.query(Incident).count() + 1
    return f"INC-{datetime.now(timezone.utc).year}-{count:03d}"


def _upsert_incident(
    db: Session,
    *,
    service_name: str,
    error_type: str,
    title: str,
    description: str,
    severity: str,
) -> tuple[Incident, bool]:
    """Return existing open incident for (service_name, error_type) or create a new one."""
    existing = (
        db.query(Incident)
        .filter(
            Incident.service_name == service_name,
            Incident.error_type == error_type,
            Incident.status != "Resolved",
        )
        .order_by(Incident.id.desc())
        .first()
    )
    if existing:
        return existing, False

    inc = Incident(
        incident_id=_next_incident_id(db),
        title=title,
        description=description,
        severity=severity,
        service_name=service_name,
        error_type=error_type,
        status="Detected",
        detected_at=datetime.now(timezone.utc),
    )
    db.add(inc)
    db.flush()
    return inc, True


def detect_from_logs(db: Session, log_entries: list[LogEntry]) -> list[Incident]:
    """Rule-based incident detection with grouping/deduplication on ingested logs."""
    created_or_updated: dict[int, Incident] = {}

    http_500_by_service: dict[str, list[LogEntry]] = {}
    for entry in log_entries:
        text = f"{entry.message}\n{entry.raw_log}".lower()

        if "timeouterror" in text or "timed out" in text:
            inc, _ = _upsert_incident(
                db,
                service_name=entry.service_name,
                error_type="DatabaseTimeout",
                title=f"Database Connection Timeout in {entry.service_name}",
                description=entry.message[:500],
                severity="Critical",
            )
            entry.incident_id = inc.id
            created_or_updated[inc.id] = inc
        elif "connection refused" in text or "database unavailable" in text or "connectionerror" in text:
            inc, _ = _upsert_incident(
                db,
                service_name=entry.service_name,
                error_type="DatabaseUnavailable",
                title=f"Database Unavailable in {entry.service_name}",
                description=entry.message[:500],
                severity="Critical",
            )
            entry.incident_id = inc.id
            created_or_updated[inc.id] = inc
        elif "http 500" in text or "status=500" in text:
            http_500_by_service.setdefault(entry.service_name, []).append(entry)
        elif entry.log_level == "ERROR" and ("traceback" in text or "exception" in text or "error" in text):
            inc, _ = _upsert_incident(
                db,
                service_name=entry.service_name,
                error_type="ApplicationException",
                title=f"Application Exception in {entry.service_name}",
                description=entry.message[:500],
                severity="High",
            )
            entry.incident_id = inc.id
            created_or_updated[inc.id] = inc

    for svc, entries in http_500_by_service.items():
        if len(entries) >= settings.http_500_threshold_count:
            inc, _ = _upsert_incident(
                db,
                service_name=svc,
                error_type="RepeatedHTTP500",
                title=f"Repeated HTTP 500 Errors in {svc}",
                description=f"Detected {len(entries)} HTTP 500 errors (threshold {settings.http_500_threshold_count}).",
                severity="Critical",
            )
            for e in entries:
                e.incident_id = inc.id
            created_or_updated[inc.id] = inc

    db.commit()
    return list(created_or_updated.values())


def detect_from_metrics(db: Session, host_metrics: dict, app_health: dict) -> list[Incident]:
    """Rule-based detection for CPU, memory, and response-time/health breaches."""
    triggered: list[Incident] = []

    if host_metrics["cpu_percent"] >= settings.cpu_threshold_percent:
        inc, _ = _upsert_incident(
            db,
            service_name="host-psutil-agent",
            error_type="HighCPU",
            title=f"High Host CPU Usage ({host_metrics['cpu_percent']}%)",
            description=f"CPU usage exceeded {settings.cpu_threshold_percent}% threshold.",
            severity="High",
        )
        triggered.append(inc)

    if host_metrics["memory_percent"] >= settings.memory_threshold_percent:
        inc, _ = _upsert_incident(
            db,
            service_name="host-psutil-agent",
            error_type="HighMemory",
            title=f"High Host Memory Usage ({host_metrics['memory_percent']}%)",
            description=f"Memory usage exceeded {settings.memory_threshold_percent}% threshold.",
            severity="High",
        )
        triggered.append(inc)

    if (
        app_health["status"] == "Healthy"
        and app_health["response_time_ms"] >= settings.response_time_threshold_ms
    ):
        inc, _ = _upsert_incident(
            db,
            service_name=app_health["service"],
            error_type="LatencyBreach",
            title=f"API Response Time Breach ({app_health['response_time_ms']}ms)",
            description=f"Health check latency exceeded {settings.response_time_threshold_ms}ms.",
            severity="Medium",
        )
        triggered.append(inc)

    if triggered:
        db.commit()
    return triggered
