# Architecture & Security Overview

## System Components

1. **Frontend (`frontend/`)**:
   - 9-page React + Vite + Tailwind CSS dashboard (`Overview`, `Live Monitoring`, `Logs Explorer`, `Incident Center`, `AI Investigation`, `Fix Center`, `Validation Center`, `Incident History`, `Settings`).
   - Communicates with the FastAPI backend via Axios (`VITE_API_BASE_URL`).

2. **Backend (`backend/`)**:
   - **API Routers**: `dashboard`, `monitoring`, `logs`, `incidents`, `investigation`, `fixes`, `validation`, `reports`.
   - **Services**:
     - `log_processor.py`: Parses `.log`/`.txt` files, extracts timestamps, levels, services, and multi-line Python stack traces.
     - `incident_detector.py`: Rule-based detection (`DatabaseTimeout`, `DatabaseUnavailable`, `RepeatedHTTP500`, `ApplicationException`, `HighCPU`, `HighMemory`, `LatencyBreach`) with `(service_name, error_type)` deduplication.
     - `gemini_service.py`: Structured JSON root-cause analysis and code-patch generation via `google-genai`.
     - `patch_service.py`: Enforces allowlisted target files (`app/db.py`, `app/main.py` inside `demo-app/`) and computes unified diffs.
     - `validation_service.py`: Creates a disposable `tempfile.TemporaryDirectory` copy of `demo-app/`, applies only `Approved` patches, and runs `pytest -q` with a 30-second timeout.

3. **Demo Application (`demo-app/`)**:
   - Sample FastAPI Orders service with `/health`, `/api/products`, `/api/orders`, and `/simulate/fault` for reproducible failure demos.

## Security Guardrails

- `GEMINI_API_KEY` is stored strictly in `backend/.env` and never exposed to the frontend.
- Arbitrary filesystem paths and path traversal (`..`) are blocked by `ALLOWLISTED_FILES`.
- Unapproved patches cannot be validated or applied.
- Original `demo-app/` source files are never overwritten during validation.
