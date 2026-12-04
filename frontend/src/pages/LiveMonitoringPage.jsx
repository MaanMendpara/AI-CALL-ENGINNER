import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertCircle, Cpu, RefreshCw, Server } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import apiClient from '../api/client';

export default function LiveMonitoringPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/monitoring/metrics');
      setMetrics(res.data);
      setError('');
      const nowLabel = new Date().toLocaleTimeString();
      setLastUpdated(nowLabel);
      setHistory((prev) => [
        ...prev.slice(-19),
        {
          time: nowLabel,
          cpu: res.data.host.cpu_percent,
          memory: res.data.host.memory_percent,
          responseMs: res.data.application.response_time_ms,
        },
      ]);
    } catch (err) {
      setError(err.response?.data?.detail || 'Monitoring disconnected: unable to reach backend.');
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(fetchMetrics, 5000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchMetrics]);

  const host = metrics?.host;
  const app = metrics?.application;

  return (
    <div>
      <PageHeader
        title="Live Monitoring"
        subtitle="Real-time host telemetry (psutil) and monitored demo application health."
        badge="Backend Connected"
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <AlertCircle className={`h-4 w-4 ${error ? 'text-red-500' : 'text-emerald-500'}`} />
          <span>
            {error ? error : `Monitoring Connected · Last updated: ${lastUpdated || '—'}`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Auto-refresh (5s)
          </label>
          <button
            type="button"
            onClick={fetchMetrics}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="nw-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Host-Level Metrics (psutil)
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">CPU Utilization</div>
              <div className="mt-1 text-lg font-bold">{host ? `${host.cpu_percent}%` : '—'}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">RAM Utilization</div>
              <div className="mt-1 text-lg font-bold">{host ? `${host.memory_percent}%` : '—'}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">Available Memory</div>
              <div className="mt-1 text-lg font-bold">
                {host ? `${(host.available_memory_mb / 1024).toFixed(1)} GB` : '—'}
              </div>
            </div>
          </div>
        </div>

        <div className="nw-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Demo Application Health
              </h2>
            </div>
            {app && <StatusBadge value={app.status} />}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">Response Time</div>
              <div className="mt-1 text-lg font-bold">{app ? `${app.response_time_ms} ms` : '—'}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">HTTP Status</div>
              <div className="mt-1 text-lg font-bold">{app?.http_status ?? 'Offline'}</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
              <div className="text-[11px] text-slate-500">Uptime</div>
              <div className="mt-1 text-lg font-bold">
                {app?.uptime_seconds != null ? `${app.uptime_seconds}s` : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="nw-card p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
            Live Host CPU & Memory (%)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Line type="monotone" dataKey="cpu" name="CPU %" stroke="#2563eb" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="memory" name="RAM %" stroke="#06b6d4" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="nw-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Demo App Health-Check Latency (ms)
            </h2>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis unit="ms" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Line type="monotone" dataKey="responseMs" name="Latency (ms)" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
