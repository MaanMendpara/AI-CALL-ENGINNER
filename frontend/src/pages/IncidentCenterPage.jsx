import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainCircuit, RefreshCw, Search } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import apiClient from '../api/client';

export default function IncidentCenterPage() {
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState([]);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/api/incidents', {
        params: {
          q: search,
          severity: severityFilter === 'ALL' ? undefined : severityFilter,
        },
      });
      setIncidents(res.data);
      if (res.data.length > 0 && !selected) {
        setSelected(res.data[0]);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load incidents from backend.');
    } finally {
      setLoading(false);
    }
  }, [search, severityFilter]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  return (
    <div>
      <PageHeader
        title="Incident Center"
        subtitle="Manage detected incidents, inspect evidence, and launch AI investigations."
        badge="Backend Connected"
      />

      <div className="nw-card mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, title, or service..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Severities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <button
          type="button"
          onClick={fetchIncidents}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="nw-card overflow-x-auto p-4 lg:col-span-2">
          {loading ? (
            <div className="p-6 text-center text-xs text-slate-500">Loading incidents...</div>
          ) : incidents.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No incidents detected yet. Upload <code className="font-mono">sample-logs/demo-orders-failure.log</code> in Logs Explorer to trigger automatic detection.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="pb-2.5 font-medium">Incident ID</th>
                  <th className="pb-2.5 font-medium">Title</th>
                  <th className="pb-2.5 font-medium">Severity</th>
                  <th className="pb-2.5 font-medium">Service</th>
                  <th className="pb-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {incidents.map((inc) => (
                  <tr
                    key={inc.incident_id}
                    onClick={() => setSelected(inc)}
                    className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/40 ${
                      selected?.incident_id === inc.incident_id ? 'bg-blue-50/60 dark:bg-blue-950/30' : ''
                    }`}
                  >
                    <td className="py-3 font-mono font-semibold text-blue-600 dark:text-cyan-400">
                      {inc.incident_id}
                    </td>
                    <td className="py-3 font-medium text-slate-800 dark:text-slate-100">{inc.title}</td>
                    <td className="py-3"><StatusBadge value={inc.severity} /></td>
                    <td className="py-3 font-mono text-slate-600 dark:text-slate-300">{inc.service_name}</td>
                    <td className="py-3"><StatusBadge value={inc.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="nw-card p-5">
          {selected ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-cyan-400">
                  {selected.incident_id}
                </span>
                <StatusBadge value={selected.severity} />
              </div>
              <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-white">{selected.title}</h2>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{selected.description}</p>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-700">
                <div><span className="text-slate-500">Error Type:</span> <span className="font-mono">{selected.error_type}</span></div>
                <div><span className="text-slate-500">Detected:</span> {new Date(selected.detected_at).toLocaleString()}</div>
                <div><span className="text-slate-500">Status:</span> <StatusBadge value={selected.status} /></div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/investigation?incident=${selected.incident_id}`)}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <BrainCircuit className="h-4 w-4" />
                Investigate with NIGHTWATCH AI
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Select an incident to view details.</p>
          )}
        </div>
      </div>
    </div>
  );
}
