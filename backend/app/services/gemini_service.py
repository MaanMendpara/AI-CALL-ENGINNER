import json
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from app.config import settings


class GeminiServiceError(Exception):
    """Raised when Gemini API is unconfigured, unreachable, or returns invalid output."""


class InvestigationAIResult(BaseModel):
    summary: str
    symptoms: list[str] = Field(default_factory=list)
    root_cause: str
    evidence: list[str] = Field(default_factory=list)
    affected_component: str
    impact: str
    recommended_solution: str
    confidence: str
    missing_information: list[str] = Field(default_factory=list)
    next_actions: list[str] = Field(default_factory=list)


class PatchAIResult(BaseModel):
    explanation: str
    proposed_code: str
    potential_risks: list[str] = Field(default_factory=list)
    validation_recommendations: list[str] = Field(default_factory=list)


def _get_client() -> genai.Client:
    if not settings.gemini_api_key.strip():
        raise GeminiServiceError(
            "GEMINI_API_KEY is not configured in backend/.env. Add a valid key to run AI investigations."
        )
    return genai.Client(api_key=settings.gemini_api_key.strip())


def analyze_incident(
    *,
    incident_payload: dict,
    logs_text: str,
    metrics_payload: dict,
    code_context: str,
) -> InvestigationAIResult:
    client = _get_client()
    prompt = f"""You are NIGHTWATCH AI, a senior Site Reliability Engineer.
Analyze the following production incident using ONLY the provided evidence.
If evidence is missing or uncertain, state that explicitly in confidence and missing_information.

INCIDENT:
{json.dumps(incident_payload, indent=2)}

RELEVANT LOGS:
{logs_text or "No logs available."}

METRICS SNAPSHOT:
{json.dumps(metrics_payload, indent=2)}

RELEVANT SOURCE CODE (demo-app):
{code_context or "No source code context available."}

Return a JSON object matching the required schema."""

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=InvestigationAIResult,
                temperature=0.2,
            ),
        )
        raw_text = response.text or ""
        data = json.loads(raw_text)
        return InvestigationAIResult.model_validate(data)
    except GeminiServiceError:
        raise
    except Exception as exc:
        raise GeminiServiceError(f"Gemini investigation failed: {exc}") from exc


def generate_patch(
    *,
    root_cause: str,
    file_path: str,
    original_code: str,
    expected_behavior: str,
) -> PatchAIResult:
    client = _get_client()
    prompt = f"""You are NIGHTWATCH AI, a senior Python engineer.
Generate a focused, minimal, syntactically valid Python file replacement for `{file_path}` to fix the root cause below.
Return the COMPLETE updated file content in `proposed_code`.

ROOT CAUSE:
{root_cause}

EXPECTED BEHAVIOR:
{expected_behavior}

ORIGINAL CODE ({file_path}):
```python
{original_code}
```

Return a JSON object matching the required schema."""

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=PatchAIResult,
                temperature=0.1,
            ),
        )
        raw_text = response.text or ""
        data = json.loads(raw_text)
        return PatchAIResult.model_validate(data)
    except GeminiServiceError:
        raise
    except Exception as exc:
        raise GeminiServiceError(f"Gemini patch generation failed: {exc}") from exc
