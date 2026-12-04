import { useEffect, useState } from 'react';
import { FileText, X } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import apiClient from '../api/client';

export default function IncidentHistoryPage() {
  const [incidents, setIncidents] = useState([]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/api/incidents')
      .then((res) => setIncidents(res.data))
      .catch(() => setError('Unable to load incident history from backend.'));
  }, []);

  const openReport = async (incidentId) => {
    setError('');
    try {
      const res = await apiClient.get(`/api/reports/incidents/${incidentId}`);
      setReport(res.data);
    } catch {
      setError('Unable to load incident report.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Incident History"
        subtitle="Audit historical incidents, root causes, and post-incident validation reports."
        badge="Backend Connected"
      />

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="nw-card overflow-x-auto p-4">
        {incidents.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">No incidents in history yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="pb-2.5 font-medium">Incident ID</th>
                <th className="pb-2.5 font-medium">Title</th>
                <th className="pb-2.5 font-medium">Severity</th>
                <th className="pb-2.5 font-medium">Date</th>
                <th className="pb-2.5 font-medium">Service</th>
                <th className="pb-2.5 font-medium">Status</th>
                <th className="pb-2.5 font-medium">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {incidents.map((inc) => (
                <tr key={inc.incident_id}>
                  <td className="py-3 font-mono font-semibold text-blue-600 dark:text-cyan-400">
                    {inc.incident_id}
                  </td>
                  <td className="py-3 font-medium text-slate-800 dark:text-slate-100">{inc.title}</td>
                  <td className="py-3"><StatusBadge value={inc.severity} /></td>
                  <td className="py-3 text-slate-500 dark:text-slate-400">
                    {new Date(inc.detected_at).toLocaleString()}
                  </td>
                  <td className="py-3 font-mono">{inc.service_name}</td>
                  <td className="py-3"><StatusBadge value={inc.status} /></td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => openReport(inc.incident_id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      View Report
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {report && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="nw-card max-h-[85vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-700">
              <div>
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-cyan-400">
                  {report.incident.incident_id}
                </span>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {report.incident.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReport(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                aria-label="Close report"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-700 dark:text-slate-300">
              <div><strong>Service:</strong> {report.incident.service_name}</div>
              <div><strong>Status:</strong> <StatusBadge value={report.incident.status} /></div>
              <div><strong>Root Cause:</strong> {report.investigation?.root_cause || report.incident.root_cause || 'Not investigated yet'}</div>
              {report.patch && (
                <div><strong>Patch:</strong> #{report.patch.id} ({report.patch.status}) — {report.patch.file_path}</div>
              )}
              {report.validation && (
                <div>
                  <strong>Validation:</strong> {report.validation.status} ({report.validation.tests_passed} passed, {report.validation.tests_failed} failed in {report.validation.execution_time}s)
                </div>
              )}
              <div>
                <strong>Timeline:</strong>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  {report.timeline.map((t, i) => (
                    <li key={i}>
                      <span className="font-mono">{new Date(t.time).toLocaleTimeString()}</span> — {t.event}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
