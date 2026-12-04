import PageHeader from '../components/common/PageHeader';
import { useTheme } from '../context/ThemeContext';
import { useApp } from '../context/AppContext';

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { backendStatus, geminiConfigured } = useApp();

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Platform configuration, Gemini integration status, and theme preferences."
        badge="Backend Connected"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="nw-card space-y-4 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Backend & AI Status</h2>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-900">
              <span className="text-slate-600 dark:text-slate-400">Backend API Connection</span>
              <span className={`font-semibold capitalize ${backendStatus === 'connected' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {backendStatus}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-900">
              <span className="text-slate-600 dark:text-slate-400">Gemini API Key</span>
              <span className={`font-semibold ${geminiConfigured ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {geminiConfigured ? 'Configured on Backend (.env)' : 'Not Configured'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-900">
              <span className="text-slate-600 dark:text-slate-400">Demo Application Target</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">http://127.0.0.1:8001</span>
            </div>
          </div>
        </div>

        <div className="nw-card space-y-4 p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Monitoring & UI Preferences</h2>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-900">
              <span className="text-slate-600 dark:text-slate-400">CPU / Memory Alert Threshold</span>
              <span className="font-mono font-semibold">85% / 85%</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-900">
              <span className="text-slate-600 dark:text-slate-400">Max Log Upload Size</span>
              <span className="font-mono font-semibold">5 MB (.log, .txt)</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 dark:bg-slate-900">
              <div>
                <div className="font-medium text-slate-800 dark:text-slate-200">Theme</div>
                <div className="text-[11px] text-slate-500">Current: {theme}</div>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-lg bg-blue-600 px-3.5 py-1.5 font-semibold text-white hover:bg-blue-700"
              >
                Switch to {theme === 'light' ? 'Dark' : 'Light'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
