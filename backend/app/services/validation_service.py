from datetime import datetime, timezone
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
from sqlalchemy.orm import Session

from app.config import settings
from app.models.incident import Incident
from app.models.patch import Patch
from app.models.validation import Validation
from app.services.monitoring_service import check_demo_app_health
from app.services.patch_service import ALLOWLISTED_FILES


def _parse_pytest_counts(output: str) -> tuple[int, int]:
    passed = 0
    failed = 0
    m_pass = re.search(r"(\d+)\s+passed", output)
    m_fail = re.search(r"(\d+)\s+failed", output)
    if m_pass:
        passed = int(m_pass.group(1))
    if m_fail:
        failed = int(m_fail.group(1))
    return passed, failed


def run_patch_validation(db: Session, patch_record: Patch) -> Validation:
    if patch_record.status != "Approved":
        raise ValueError("Patch must be Approved before running validation.")

    normalized = patch_record.file_path.replace("\\", "/").lstrip("/")
    if normalized not in ALLOWLISTED_FILES:
        raise ValueError(f"Patch target '{patch_record.file_path}' is not allowlisted.")

    incident = db.query(Incident).filter(Incident.id == patch_record.incident_id).first()
    if incident:
        incident.status = "Testing"
        db.commit()

    demo_src = Path(settings.demo_app_dir).resolve()
    start = time.perf_counter()
    status_str = "INCONCLUSIVE"
    stdout = ""
    stderr = ""
    exit_code = -1
    tests_passed = 0
    tests_failed = 0

    try:
        with tempfile.TemporaryDirectory(prefix="nightwatch_val_") as tmpdir:
            isolated_dir = Path(tmpdir) / "demo-app"
            shutil.copytree(demo_src, isolated_dir)

            target_file = (isolated_dir / normalized).resolve()
            if isolated_dir not in target_file.parents:
                raise ValueError("Invalid target path inside isolated copy.")
            target_file.write_text(patch_record.proposed_code, encoding="utf-8")

            proc = subprocess.run(
                [sys.executable, "-m", "pytest", "-q"],
                cwd=str(isolated_dir),
                capture_output=True,
                text=True,
                timeout=30,
            )
            stdout = proc.stdout or ""
            stderr = proc.stderr or ""
            exit_code = proc.returncode
            tests_passed, tests_failed = _parse_pytest_counts(f"{stdout}\n{stderr}")

            if exit_code == 0 and tests_failed == 0 and tests_passed > 0:
                status_str = "PASSED"
            else:
                status_str = "FAILED"
    except subprocess.TimeoutExpired as exc:
        stdout = (exc.stdout or "") if isinstance(exc.stdout, str) else ""
        stderr = "Validation timed out after 30 seconds."
        status_str = "INCONCLUSIVE"
    except Exception as exc:
        stderr = str(exc)
        status_str = "INCONCLUSIVE"

    elapsed = round(time.perf_counter() - start, 2)
    health = check_demo_app_health()
    health_label = f"{health['status']} ({health['http_status'] or 'Offline'})"

    val = Validation(
        incident_id=patch_record.incident_id,
        patch_id=patch_record.id,
        status=status_str,
        tests_passed=tests_passed,
        tests_failed=tests_failed,
        execution_time=elapsed,
        stdout=stdout,
        stderr=stderr,
        exit_code=exit_code,
        health_check_status=health_label,
    )
    db.add(val)

    if incident:
        if status_str == "PASSED":
            incident.status = "Resolved"
            incident.resolved_at = datetime.now(timezone.utc)
        elif status_str == "FAILED":
            incident.status = "Failed"
        else:
            incident.status = "Needs Human Review"

    db.commit()
    db.refresh(val)
    return val
