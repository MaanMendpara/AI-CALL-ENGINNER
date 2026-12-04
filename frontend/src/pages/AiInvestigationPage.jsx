import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, BrainCircuit, FileCode2, Sparkles } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import apiClient from '../api/client';

function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export default function AiInvestigationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('incident') || '');
  const [investigation, setInvestigation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/api/incidents')
      .then((res) => {
        setIncidents(res.data);
        if (!selectedId && res.data.length > 0) {
          setSelectedId(res.data[0].incident_id);
        }
      })
      .catch(() => setError('Unable to load incidents from backend.'));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    apiClient
      .get(`/api/ai/investigations/by-incident/${selectedId}`)
      .then((res) => {
        setInvestigation(res.data[0] || null);
      })
      .catch(() => setInvestigation(null));
  }, [selectedId]);

  const handleInvestigate = async () => {
    if (!selectedId) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.post(`/api/ai/investigate/${selectedId}`);
      setInvestigation(res.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'AI investigation failed. Check that GEMINI_API_KEY is configured in backend/.env.'
      );
    } finally {
      setLoading(false);
    }
  };

  const symptoms = safeJsonParse(investigation?.symptoms, []);
  const evidence = safeJsonParse(investigation?.evidence, []);
  const recs = safeJsonParse(investigation?.recommendations, {});

  return (
    <div>
      <PageHeader
        title="AI Investigation Center"
        subtitle="Structured root-cause analysis powered by Google Gemini."
        badge="Backend Connected"
      />

      <div className="nw-card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <label htmlFor="inv-incident" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Incident:
          </label>
          <select
            id="inv-incident"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
          >
            {incidents.length === 0 && <option value="">No incidents available</option>}
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                {inc.incident_id} — {inc.title}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleInvestigate}
          disabled={loading || !selectedId}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {loading ? 'Investigating with Gemini...' : 'Investigate with NIGHTWATCH AI'}
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!investigation ? (
        <div className="nw-card p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Select an incident and click <strong>Investigate with NIGHTWATCH AI</strong> to run a Gemini root-cause analysis.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="nw-card p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Incident Summary</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{investigation.summary}</p>
            </div>
            <div className="nw-card p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Observed Symptoms</h2>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                {symptoms.map((s, idx) => <li key={idx}>{s}</li>)}
              </ul>
            </div>
          </div>

          <div className="nw-card border-l-4 border-l-blue-600 p-5 dark:border-l-cyan-400">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Root Cause</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">{investigation.root_cause}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="nw-card p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Evidence</h2>
              <ul className="mt-2 space-y-1.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                {evidence.map((e, idx) => (
                  <li key={idx} className="rounded bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900">{e}</li>
                ))}
              </ul>
            </div>
            <div className="nw-card space-y-3 p-5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Affected Component</h2>
                <p className="mt-1 font-mono text-xs text-blue-600 dark:text-cyan-400">{investigation.affected_component}</p>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Impact</h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{recs.impact || '—'}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="nw-card p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recommended Solution</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {recs.recommended_solution || '—'}
              </p>
              <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Next Actions</h3>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                {(recs.next_actions || []).map((a, idx) => <li key={idx}>{a}</li>)}
              </ol>
            </div>

            <div className="nw-card p-5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Confidence & Uncertainty</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{investigation.confidence}</p>
              <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Missing Evidence</h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600 dark:text-slate-300">
                {(recs.missing_information || []).map((m, idx) => <li key={idx}>{m}</li>)}
              </ul>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => navigate(`/fixes?incident=${selectedId}`)}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-cyan-700"
            >
              <FileCode2 className="h-4 w-4" />
              Generate Code Fix →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
