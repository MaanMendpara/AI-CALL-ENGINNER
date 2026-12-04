import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, RefreshCw, Search, Upload } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import apiClient from '../api/client';

const LEVELS = ['ALL', 'ERROR', 'WARNING', 'INFO', 'DEBUG'];

export default function LogsExplorerPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [uploadMsg, setUploadMsg] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/api/logs/search', {
        params: {
          q: search,
          level: levelFilter === 'ALL' ? undefined : levelFilter,
          limit: 200,
        },
      });
      setLogs(res.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Unable to reach backend /api/logs/search. Ensure FastAPI is running on port 8000.'
      );
    } finally {
      setLoading(false);
    }
  }, [search, levelFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadMsg('');
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('service_name', 'demo-orders-api');
      const res = await apiClient.post('/api/logs/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadMsg(
        `Ingested ${res.data.entries_ingested} entries from "${res.data.filename}" (${res.data.error_count} errors, ${res.data.warning_count} warnings).`
      );
      await fetchLogs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to upload log file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div>
      <PageHeader
        title="Logs Explorer"
        subtitle="Upload, parse, search, and inspect application logs and stack traces."
        badge="Backend Connected"
      />

      <div className="nw-card mb-5 p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search log messages, services, or stack traces..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  levelFilter === lvl
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchLogs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700">
              <Upload className="h-4 w-4" />
              <span>{uploading ? 'Uploading...' : 'Upload .log / .txt'}</span>
              <input type="file" accept=".log,.txt" onChange={handleUpload} disabled={uploading} className="hidden" />
            </label>
          </div>
        </div>

        {uploadMsg && (
          <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">{uploadMsg}</p>
        )}
        {error && (
          <p className="mt-3 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
        )}
      </div>

      <div className="nw-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading logs from backend...</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No log entries found. Upload <code className="font-mono">sample-logs/demo-orders-failure.log</code> to get started.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700/70">
            {logs.map((log) => {
              const hasTrace = log.raw_log && log.raw_log.includes('\n');
              const isOpen = expandedId === log.id;
              return (
                <div key={log.id} className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/70">
                  <div className="flex items-start gap-2.5">
                    {hasTrace ? (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : log.id)}
                        className="mt-0.5 rounded p-0.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                        aria-label="Toggle stack trace"
                      >
                        {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    ) : (
                      <span className="w-5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                        <StatusBadge value={log.log_level} />
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                          {log.service_name}
                        </span>
                      </div>
                      <p className="mt-1.5 break-words font-mono text-xs text-slate-800 dark:text-slate-200">
                        {log.message}
                      </p>
                    </div>
                  </div>

                  {hasTrace && isOpen && (
                    <pre className="mt-3 overflow-x-auto rounded-lg border border-red-200/70 bg-slate-950 p-3 font-mono text-xs text-red-200 dark:border-red-900/60">
                      {log.raw_log}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
