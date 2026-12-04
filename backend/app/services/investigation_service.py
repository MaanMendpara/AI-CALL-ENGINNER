import json
from pathlib import Path
from sqlalchemy.orm import Session

from app.config import settings
from app.models.incident import Incident
from app.models.investigation import Investigation
from app.models.log import LogEntry
from app.services import gemini_service
from app.services.monitoring_service import check_demo_app_health, get_host_metrics


def _read_demo_code_context() -> str:
    demo_dir = Path(settings.demo_app_dir).resolve()
    snippets: list[str] = []
    for rel in ("app/main.py", "app/db.py"):
        target = (demo_dir / rel).resolve()
        if target.is_file() and demo_dir in target.parents:
            content = target.read_text(encoding="utf-8", errors="replace")
            snippets.append(f"### {rel}\n```python\n{content[:4000]}\n```")
    return "\n\n".join(snippets)


def run_investigation(db: Session, incident: Incident) -> Investigation:
    incident.status = "Investigating"
    db.commit()

    logs = (
        db.query(LogEntry)
        .filter(LogEntry.incident_id == incident.id)
        .order_by(LogEntry.timestamp.desc())
        .limit(20)
        .all()
    )
    if not logs:
        logs = (
            db.query(LogEntry)
            .filter(LogEntry.service_name == incident.service_name)
            .order_by(LogEntry.timestamp.desc())
            .limit(15)
            .all()
        )

    logs_text = "\n".join(
        f"[{l.timestamp.isoformat()}] [{l.log_level}] {l.service_name}: {l.raw_log}"
        for l in logs
    )

    metrics = {
        "host": get_host_metrics(),
        "application": check_demo_app_health(),
    }
    code_context = _read_demo_code_context()

    ai_result = gemini_service.analyze_incident(
        incident_payload={
            "incident_id": incident.incident_id,
            "title": incident.title,
            "description": incident.description,
            "severity": incident.severity,
            "service_name": incident.service_name,
            "error_type": incident.error_type,
        },
        logs_text=logs_text,
        metrics_payload=metrics,
        code_context=code_context,
    )

    inv = Investigation(
        incident_id=incident.id,
        summary=ai_result.summary,
        symptoms=json.dumps(ai_result.symptoms),
        root_cause=ai_result.root_cause,
        evidence=json.dumps(ai_result.evidence),
        affected_component=ai_result.affected_component,
        recommendations=json.dumps(
            {
                "impact": ai_result.impact,
                "recommended_solution": ai_result.recommended_solution,
                "missing_information": ai_result.missing_information,
                "next_actions": ai_result.next_actions,
            }
        ),
        confidence=ai_result.confidence,
        ai_model=settings.gemini_model,
    )
    db.add(inv)
    incident.status = "Root Cause Identified"
    incident.root_cause = ai_result.root_cause
    db.commit()
    db.refresh(inv)
    return inv
