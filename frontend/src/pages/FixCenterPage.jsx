import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Check, Play, Sparkles, X } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import apiClient from '../api/client';

export default function FixCenterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [incidents, setIncidents] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(searchParams.get('incident') || '');
  const [patch, setPatch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/api/incidents')
      .then((res) => {
        setIncidents(res.data);
        if (!selectedIncident && res.data.length > 0) {
          setSelectedIncident(res.data[0].incident_id);
        }
      })
      .catch(() => setError('Unable to load incidents from backend.'));
  }, []);

  useEffect(() => {
    if (!selectedIncident) return;
    apiClient
      .get(`/api/fixes/by-incident/${selectedIncident}`)
      .then((res) => setPatch(res.data[0] || null))
      .catch(() => setPatch(null));
  }, [selectedIncident]);

  const handleGenerate = async () => {
    if (!selectedIncident) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.post(`/api/fixes/generate/${selectedIncident}`);
      setPatch(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate code fix.');
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (action) => {
    if (!patch) return;
    setError('');
    try {
      const res = await apiClient.post(`/api/fixes/${patch.id}/${action}`);
      setPatch(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || `Failed to ${action} patch.`);
    }
  };

  return (
    <div>
      <PageHeader
        title="Fix Center"
        subtitle="Generate focused code patches, inspect diffs, and approve before validation."
        badge="Backend Connected"
      />

      <div className="nw-card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <label htmlFor="fix-incident" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Incident:
          </label>
          <select
            id="fix-incident"
            value={selectedIncident}
            onChange={(e) => setSelectedIncident(e.target.value)}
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
          onClick={handleGenerate}
          disabled={loading || !selectedIncident}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {loading ? 'Generating Patch...' : 'Generate Code Fix'}
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!patch ? (
        <div className="nw-card p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Run an AI Investigation first, then click <strong>Generate Code Fix</strong> to create a patch for the allowlisted demo-app file.
        </div>
      ) : (
        <>
          <div className="nw-card mb-6 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-700">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-blue-600 dark:text-cyan-400">
                    PATCH-{patch.id}
                  </span>
                  <StatusBadge value={patch.status} />
                </div>
                <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">
                  Target File: {patch.file_path}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDecision('approve')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve Patch
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision('reject')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject Patch
                </button>
                <button
                  type="button"
                  disabled={patch.status !== 'Approved'}
                  onClick={() => navigate(`/validation?patch=${patch.id}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Play className="h-3.5 w-3.5" />
                  Run Validation
                </button>
              </div>
            </div>

            <div className="mt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Explanation</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {patch.explanation}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="nw-card overflow-hidden">
              <div className="border-b border-slate-200 bg-red-50/70 px-4 py-2.5 text-xs font-semibold text-red-800 dark:border-slate-700 dark:bg-red-950/40 dark:text-red-300">
                Original Code ({patch.file_path})
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs text-slate-800 dark:text-slate-200">
                {patch.original_code}
              </pre>
            </div>

            <div className="nw-card overflow-hidden">
              <div className="border-b border-slate-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-slate-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                Proposed Code ({patch.file_path})
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs text-slate-800 dark:text-slate-200">
                {patch.proposed_code}
              </pre>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
