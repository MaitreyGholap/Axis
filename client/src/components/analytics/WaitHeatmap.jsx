import { useState } from 'react';
import { ChartCard, ER_BASELINE } from './ChartCard';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const BANDS = ['Early Morning', 'Late Morning', 'Afternoon', 'Evening', 'Night'];
const BAND_HOURS = { 'Early Morning': '05–08', 'Late Morning': '08–12', Afternoon: '12–17', Evening: '17–21', Night: '21–05' };

// One hue (amber), dark -> bright as the wait grows. Text uses neutral inks, never the fill colour.
const STEPS = [
  { bg: '#451a03', text: '#e4e4e7' },
  { bg: '#78350f', text: '#f4f4f5' },
  { bg: '#b45309', text: '#fafafa' },
  { bg: '#f59e0b', text: '#18181b' },
  { bg: '#fcd34d', text: '#18181b' },
];

const stepFor = (value, min, max) => {
  if (max === min) return STEPS[2];
  const i = Math.min(STEPS.length - 1, Math.floor(((value - min) / (max - min)) * STEPS.length));
  return STEPS[i];
};

// Average ER wait for every weekday x time-of-day cell.
export const WaitHeatmap = ({ data }) => {
  const [hover, setHover] = useState(null);
  const cells = new Map((data ?? []).map((c) => [`${c.day}|${c.band}`, c]));
  const values = (data ?? []).map((c) => c.avgWait).filter((v) => v !== null);
  const min = Math.min(...values);
  const max = Math.max(...values);

  const footer = (
    <div className="flex items-center justify-between gap-4 text-xs text-zinc-500">
      <span aria-live="polite">
        {hover
          ? `${hover.day} · ${hover.band} (${BAND_HOURS[hover.band]}): ${hover.avgWait ?? '—'} min average over ${hover.visits} visits`
          : 'Hover a cell for details'}
      </span>
      <span className="flex items-center gap-1 shrink-0">
        {Math.round(min)}m
        {STEPS.map((s) => <span key={s.bg} className="w-4 h-2.5 rounded-sm" style={{ backgroundColor: s.bg }} />)}
        {Math.round(max)}m
      </span>
    </div>
  );

  return (
    <ChartCard title="When waits are longest" subtitle={`Average ER wait (min) by day and time · ${ER_BASELINE}`} isEmpty={!values.length} footer={footer}>
      <div className="h-full grid gap-[2px]" style={{ gridTemplateColumns: 'auto repeat(5, minmax(0, 1fr))', gridTemplateRows: 'auto repeat(7, minmax(0, 1fr))' }}>
        <span />
        {BANDS.map((b) => (
          <span key={b} className="text-[11px] text-zinc-500 text-center pb-1 truncate" title={`${b} ${BAND_HOURS[b]}`}>{b}</span>
        ))}
        {DAYS.map((day) => [
          <span key={day} className="text-[11px] text-zinc-500 pr-2 self-center">{day.slice(0, 3)}</span>,
          ...BANDS.map((band) => {
            const cell = cells.get(`${day}|${band}`) ?? { day, band, avgWait: null, visits: 0 };
            const step = cell.avgWait === null ? { bg: '#27272a', text: '#71717a' } : stepFor(cell.avgWait, min, max);
            return (
              <button
                type="button"
                key={band}
                onMouseEnter={() => setHover(cell)}
                onFocus={() => setHover(cell)}
                onMouseLeave={() => setHover(null)}
                aria-label={`${day} ${band}: ${cell.avgWait ?? 'no'} minutes average, ${cell.visits} visits`}
                className="rounded-[4px] text-xs font-mono flex items-center justify-center min-h-6 outline-none focus-visible:ring-2 focus-visible:ring-zinc-100 hover:ring-2 hover:ring-zinc-100/70"
                style={{ backgroundColor: step.bg, color: step.text }}
              >
                {cell.avgWait === null ? '—' : Math.round(cell.avgWait)}
              </button>
            );
          }),
        ])}
      </div>
    </ChartCard>
  );
};
