import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, HeartPulse, Play, Terminal } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import apiClient from '../api/client';

export default function ValidationCenterPage() {
  const [searchParams] = useSearchParams();
  const [patchId, setPatchId] = useState(searchParams.get('patch') || '');
  const [validation, setValidation] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!patchId) return;
    apiClient
      .get(`/api/fixes/${patchId}`)
      .then((res) => {
        if (res.data?.incident_id) {
          return apiClient.get('/api/incidents').then((incRes) => {
            const match = incRes.data.find((i) => i.id === res.data.incident_id);
            if (match) {
              return apiClient.get(`/api/validation/by-incident/${match.incident_id}`);
            }
            return null;
          });
        }
        return null;
      })
      .then((valRes) => {
        if (valRes?.data?.length) setValidation(valRes.data[0]);
      })
      .catch(() => {});
  }, [patchId]);

  const handleRunValidation = async () => {
    if (!patchId) return;
    setRunning(true);
    setError('');
    try {
      const res = await apiClient.post(`/api/validation/run/${patchId}`);
      setValidation(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Validation failed to run.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Validation Center"
        subtitle="Execute Pytest suites and service health checks on approved patches in an isolated copy."
        badge="Backend Connected"
      />

      <div className="nw-card mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="val-patch-id" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Approved Patch ID:
          </label>
          <input
            id="val-patch-id"
            type="number"
            value={patchId}
            onChange={(e) => setPatchId(e.target.value)}
            placeholder="e.g. 1"
            className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          {validation && <StatusBadge value={validation.status} />}
        </div>

        <button
          type="button"
          onClick={handleRunValidation}
          disabled={running || !patchId}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {running ? 'Running Pytest in Isolated Copy...' : 'Run Validation'}
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!validation ? (
        <div className="nw-card p-8 text-center text-xs text-slate-500 dark:text-slate-400">
          Enter an Approved Patch ID (or navigate from Fix Center) and click <strong>Run Validation</strong>.
        </div>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="nw-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Tests Passed</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {validation.tests_passed}
              </div>
            </div>
            <div className="nw-card p-4">
              <div className="text-xs text-slate-500">Tests Failed</div>
              <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {validation.tests_failed}
              </div>
            </div>
            <div className="nw-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Execution Time</span>
                <Clock className="h-4 w-4 text-blue-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                {validation.execution_time}s
              </div>
            </div>
            <div className="nw-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Health Check</span>
                <HeartPulse className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-200">
                {validation.health_check_status}
              </div>
            </div>
          </div>

          <div className="nw-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-slate-500" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Pytest Output (exit code: {validation.exit_code})
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                {new Date(validation.created_at).toLocaleString()}
              </span>
            </div>
            <pre className="overflow-x-auto bg-slate-950 p-4 font-mono text-xs text-emerald-300">
              {validation.stdout || validation.stderr || '(no output)'}
            </pre>
          </div>
        </>
      )}
    </div>
  );
}
