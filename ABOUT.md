# About NIGHTWATCH AI & Developer

## Project Overview

**NIGHTWATCH AI** (*The AI On-Call Engineer — Detect. Investigate. Repair. Verify.*) is an autonomous Site Reliability Engineering (SRE) platform built to automate the full incident response lifecycle:

1. **Detect** — Ingests application logs (`.log`/`.txt`) and live host/application metrics (`psutil` + `/health` probes), automatically grouping and deduplicating incidents.
2. **Investigate** — Uses Google Gemini (`google-genai`) with structured JSON schemas to analyze logs, metrics, and allowlisted source code to identify the most likely root cause.
3. **Repair** — Generates focused, minimal code patches for allowlisted target files with unified diffs and human-in-the-loop approval/rejection.
4. **Verify** — Copies the target application into a disposable temporary directory, applies the approved patch, and runs `pytest` + health checks before marking an incident resolved.

---

## Author

- **Name**: Maan Mendpara
- **GitHub**: [MaanMendpara](https://github.com/MaanMendpara)
- **Repository**: [AI-CALL-ENGINNER](https://github.com/MaanMendpara/AI-CALL-ENGINNER)

---

## Built With

- **Frontend**: React 18, Vite, Tailwind CSS, Recharts, Lucide React
- **Backend**: Python, FastAPI, Uvicorn, SQLAlchemy, SQLite, `psutil`, Google Gemini (`google-genai`)
- **Testing**: Pytest, FastAPI `TestClient`
