# NIGHTWATCH AI

**The AI On-Call Engineer — Detect. Investigate. Repair. Verify.**

NIGHTWATCH AI is a full-stack autonomous SRE platform that monitors applications, ingests logs and metrics, detects incidents, investigates root causes with Google Gemini, generates allowlisted code patches, and validates fixes in an isolated test copy before marking incidents resolved.

---

## Architecture

- **`frontend/`**: React + Vite + Tailwind CSS + Recharts + Lucide Icons
- **`backend/`**: FastAPI + SQLAlchemy + SQLite + `psutil` + `google-genai`
- **`demo-app/`**: Sample FastAPI Orders service (`/health`, `/api/products`, `/api/orders`, `/simulate/fault`)
- **`sample-logs/`**: Sample `.log` file (`demo-orders-failure.log`) for testing log ingestion & incident detection

---

## Windows Setup & Running Locally

### 1. Configure Backend & Gemini API Key

```powershell
cd C:\Users\man_m\.gemini\antigravity\scratch\nightwatch-ai\backend
copy .env.example .env
```

Edit `backend\.env` and set your Gemini API key:
```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

### 2. Start the Backend (Terminal 1)

```powershell
cd C:\Users\man_m\.gemini\antigravity\scratch\nightwatch-ai\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
- API Docs (Swagger UI): **http://127.0.0.1:8000/docs**

### 3. Start the Demo Application (Terminal 2 — Optional for Live Health Checks)

```powershell
cd C:\Users\man_m\.gemini\antigravity\scratch\nightwatch-ai\demo-app
..\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8001
```

### 4. Start the Frontend (Terminal 3)

```powershell
cd C:\Users\man_m\.gemini\antigravity\scratch\nightwatch-ai\frontend
npm install
npm run dev
```
- Dashboard URL: **http://localhost:5173**

---

## End-to-End Demo Workflow

1. Open **http://localhost:5173** to view **Overview** and **Live Monitoring**.
2. Go to **Logs Explorer** (`/logs`) and upload `sample-logs\demo-orders-failure.log`.
3. Go to **Incident Center** (`/incidents`) to see the auto-detected `DatabaseTimeout` incident.
4. Click **Investigate with NIGHTWATCH AI** to run structured Gemini root-cause analysis.
5. Click **Generate Code Fix** to create a patch in **Fix Center** (`/fixes`), review the diff, and click **Approve Patch**.
6. Click **Run Validation** to execute `pytest` in an isolated temporary copy of `demo-app` in **Validation Center** (`/validation`).
7. Go to **Incident History** (`/history`) and click **View Report** to inspect the complete post-incident report.

---

## Running Tests

```powershell
cd C:\Users\man_m\.gemini\antigravity\scratch\nightwatch-ai\backend
.\.venv\Scripts\python.exe -m pytest -v
```
