import { ChartBar } from '@phosphor-icons/react';

export const ER_BASELINE = 'ER baseline · simulated public dataset (2024)';

// Card frame shared by the analytics charts, with an empty state for "the job hasn't run yet".
export const ChartCard = ({ title, subtitle, isEmpty, children, footer }) => (
  <div className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
    <div className="mb-4">
      <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">{title}</h3>
      {subtitle && <p className="text-sm text-zinc-500">{subtitle}</p>}
    </div>
    {isEmpty ? (
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 text-zinc-500">
        <ChartBar size={28} />
        <p className="text-sm">No data yet. This appears after the hourly analytics job has run.</p>
      </div>
    ) : (
      <div className="flex-1 min-h-0">{children}</div>
    )}
    {footer && !isEmpty && <div className="mt-3">{footer}</div>}
  </div>
);
