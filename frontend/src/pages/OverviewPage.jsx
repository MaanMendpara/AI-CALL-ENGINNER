import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileText,
  HardDrive,
  ShieldCheck,
} from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import apiClient from '../api/client';

export default function OverviewPage() {
  const [overview, setOverview] = useState(null);
  const [activity, setActivity] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/api/dashboard/overview'),
      apiClient.get('/api/dashboard/activity'),
      apiClient.get('/api/incidents'),
      apiClient.get('/api/monitoring/services'),
    ])
      .then(([ovRes, actRes, incRes, svcRes]) => {
        setOverview(ovRes.data);
        setActivity(actRes.data.items || []);
        setIncidents(incRes.data.slice(0, 5));
        setServices(svcRes.data.services || []);
        setError('');
      })
      .catch(() => {
        setError('Monitoring disconnected: unable to reach FastAPI backend on port 8000.');
      });
  }, []);

  const cards = [
    { label: 'System Status', value: overview?.system_status ?? 'Disconnected', icon: ShieldCheck, accent: 'text-blue-600 dark:text-cyan-400' },
    { label: 'Total Incidents', value: overview?.total_incidents ?? '—', icon: AlertTriangle, accent: 'text-slate-700 dark:text-slate-200' },
    { label: 'Active Incidents', value: overview?.active_incidents ?? '—', icon: Activity, accent: 'text-red-600 dark:text-red-400' },
    { label: 'Resolved Incidents', value: overview?.resolved_incidents ?? '—', icon: CheckCircle2, accent: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Host CPU Usage', value: overview?.cpu_usage != null ? `${overview.cpu_usage}%` : '—', icon: Cpu, accent: 'text-blue-600 dark:text-cyan-400' },
    { label: 'Host Memory Usage', value: overview?.memory_usage != null ? `${overview.memory_usage}%` : '—', icon: HardDrive, accent: 'text-blue-600 dark:text-cyan-400' },
    { label: 'Ingested Logs', value: overview?.total_logs ?? '—', icon: FileText, accent: 'text-slate-700 dark:text-slate-200' },
  ];

  return (
    <div>
      <PageHeader
        title="Overview Dashboard"
        subtitle="Live system health, incident activity, and autonomous SRE pipeline status."
        badge="Backend Connected"
      />

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, accent }) => (
          <div key={label} className="nw-card p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
              <Icon className={`h-4 w-4 ${accent}`} />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{value}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="nw-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Incidents</h2>
            <Link to="/incidents" className="text-xs font-medium text-blue-600 hover:underline dark:text-cyan-400">
              All Incidents →
            </Link>
          </div>
          {incidents.length === 0 ? (
            <p className="py-4 text-xs text-slate-500">No incidents recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="pb-2 font-medium">ID</th>
                    <th className="pb-2 font-medium">Title</th>
                    <th className="pb-2 font-medium">Severity</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {incidents.map((inc) => (
                    <tr key={inc.incident_id}>
                      <td className="py-2.5 font-mono font-medium text-blue-600 dark:text-cyan-400">
                        {inc.incident_id}
                      </td>
                      <td className="py-2.5 font-medium text-slate-800 dark:text-slate-200">{inc.title}</td>
                      <td className="py-2.5"><StatusBadge value={inc.severity} /></td>
                      <td className="py-2.5"><StatusBadge value={inc.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-700">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Service Health
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {services.map((svc) => (
                <div
                  key={svc.name}
                  className="flex items-center justify-between rounded-lg border border-slate-200/80 px-3 py-2.5 dark:border-slate-700"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{svc.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {svc.type} · {svc.latency_ms}ms
                    </div>
                  </div>
                  <StatusBadge value={svc.status} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="nw-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
            Recent Activity
          </h2>
          {activity.length === 0 ? (
            <p className="text-xs text-slate-500">No activity recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {activity.map((item) => (
                <div key={item.id} className="border-l-2 border-blue-500 pl-3 dark:border-cyan-400">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">{item.type}</span>
                    <StatusBadge value={item.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{item.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
