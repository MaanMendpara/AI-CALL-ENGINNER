import { Info } from 'lucide-react';

export default function PreviewBanner({ message }) {
  return (
    <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/40 dark:text-amber-200">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
      <div>
        <span className="font-semibold">Simulated Preview Data: </span>
        {message ||
          'Backend APIs are not connected yet (Checkpoint 2 UI preview). All metrics and records shown below are labeled sample data.'}
      </div>
    </div>
  );
}
