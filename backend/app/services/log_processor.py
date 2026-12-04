from dataclasses import dataclass
from datetime import datetime, timezone
import re

ALLOWED_EXTENSIONS = {".log", ".txt"}
VALID_LEVELS = {"ERROR", "WARNING", "INFO", "DEBUG", "CRITICAL"}

# Matches e.g.:
# 2026-12-04 00:54:22,114 [ERROR] demo-orders-api: POST /api/orders failed
# 2026-12-04T00:54:22Z ERROR [demo-orders-api] Message...
LOG_PATTERN = re.compile(
    r"^(?P<ts>\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?Z?)\s+"
    r"(?:\[(?P<lvl_b>[A-Z]+)\]|(?P<lvl>[A-Z]+))\s+"
    r"(?:\[(?P<svc_b>[^\]]+)\]|(?P<svc>[a-zA-Z0-9_.-]+):)?\s*"
    r"(?P<msg>.*)$"
)


@dataclass
class ParsedLog:
    timestamp: datetime
    log_level: str
    service_name: str
    message: str
    raw_log: str


def _parse_timestamp(raw_ts: str) -> datetime:
    cleaned = raw_ts.replace(",", ".").replace("Z", "+00:00")
    try:
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except ValueError:
        return datetime.now(timezone.utc)


def _normalize_level(raw_level: str | None) -> str:
    if not raw_level:
        return "INFO"
    lvl = raw_level.upper()
    if lvl == "WARN":
        return "WARNING"
    if lvl == "CRITICAL":
        return "ERROR"
    return lvl if lvl in VALID_LEVELS else "INFO"


def parse_log_content(content: str, default_service: str = "demo-app") -> list[ParsedLog]:
    """Parse raw .log/.txt text into structured log entries, grouping stack traces."""
    entries: list[ParsedLog] = []
    current: ParsedLog | None = None

    for raw_line in content.splitlines():
        if not raw_line.strip():
            continue

        match = LOG_PATTERN.match(raw_line)
        if match:
            if current is not None:
                entries.append(current)
            ts = _parse_timestamp(match.group("ts"))
            lvl = _normalize_level(match.group("lvl_b") or match.group("lvl"))
            svc = (match.group("svc_b") or match.group("svc") or default_service).strip()
            msg = (match.group("msg") or "").strip() or raw_line.strip()
            current = ParsedLog(
                timestamp=ts,
                log_level=lvl,
                service_name=svc,
                message=msg,
                raw_log=raw_line,
            )
        elif current is not None and (
            raw_line.startswith((" ", "\t", "Traceback", "File "))
            or "Error:" in raw_line
            or "Exception:" in raw_line
        ):
            current.raw_log = f"{current.raw_log}\n{raw_line}"
        else:
            if current is not None:
                entries.append(current)
            upper = raw_line.upper()
            inferred_level = (
                "ERROR"
                if "ERROR" in upper or "EXCEPTION" in upper or "TRACEBACK" in upper
                else "WARNING"
                if "WARN" in upper
                else "DEBUG"
                if "DEBUG" in upper
                else "INFO"
            )
            current = ParsedLog(
                timestamp=datetime.now(timezone.utc),
                log_level=inferred_level,
                service_name=default_service,
                message=raw_line.strip(),
                raw_log=raw_line,
            )

    if current is not None:
        entries.append(current)

    return entries
