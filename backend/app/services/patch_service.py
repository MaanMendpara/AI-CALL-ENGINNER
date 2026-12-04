from datetime import datetime, timezone
import difflib
from pathlib import Path
from sqlalchemy.orm import Session

from app.config import settings
from app.models.incident import Incident
from app.models.investigation import Investigation
from app.models.patch import Patch
from app.services import gemini_service

ALLOWLISTED_FILES = {"app/db.py", "app/main.py"}


def resolve_allowlisted_file(rel_path: str) -> Path:
    normalized = rel_path.replace("\\", "/").lstrip("/")
    if normalized not in ALLOWLISTED_FILES:
        raise ValueError(f"Target file '{rel_path}' is not in the allowlisted demo-app files.")
    demo_dir = Path(settings.demo_app_dir).resolve()
    target = (demo_dir / normalized).resolve()
    if demo_dir not in target.parents or not target.is_file():
        raise ValueError(f"Allowlisted file '{normalized}' does not exist in demo-app.")
    return target


def generate_fix_for_incident(
    db: Session,
    incident: Incident,
    target_file: str = "app/db.py",
) -> Patch:
    investigation = (
        db.query(Investigation)
        .filter(Investigation.incident_id == incident.id)
        .order_by(Investigation.created_at.desc())
        .first()
    )
    if not investigation:
        raise ValueError("Run AI Investigation before generating a code fix.")

    if "main.py" in investigation.affected_component and "db.py" not in investigation.affected_component:
        target_file = "app/main.py"

    resolved = resolve_allowlisted_file(target_file)
    original_code = resolved.read_text(encoding="utf-8")

    ai_patch = gemini_service.generate_patch(
        root_cause=investigation.root_cause,
        file_path=target_file,
        original_code=original_code,
        expected_behavior="Handle errors gracefully and pass all demo-app Pytest cases.",
    )

    diff_lines = difflib.unified_diff(
        original_code.splitlines(keepends=True),
        ai_patch.proposed_code.splitlines(keepends=True),
        fromfile=f"a/{target_file}",
        tofile=f"b/{target_file}",
    )
    patch_diff = "".join(diff_lines)

    patch_record = Patch(
        incident_id=incident.id,
        investigation_id=investigation.id,
        file_path=target_file,
        original_code=original_code,
        proposed_code=ai_patch.proposed_code,
        patch_diff=patch_diff,
        explanation=ai_patch.explanation,
        status="Pending",
    )
    db.add(patch_record)
    incident.status = "Fix Proposed"
    db.commit()
    db.refresh(patch_record)
    return patch_record


def approve_patch(db: Session, patch_record: Patch) -> Patch:
    patch_record.status = "Approved"
    patch_record.approved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(patch_record)
    return patch_record


def reject_patch(db: Session, patch_record: Patch) -> Patch:
    patch_record.status = "Rejected"
    db.commit()
    db.refresh(patch_record)
    return patch_record
