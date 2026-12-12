import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ChartCard, ER_BASELINE } from './ChartCard';

// Categorical slots validated for the zinc-900 surface (CVD ΔE ≥ 12.8, contrast ≥ 3:1).
const STAGES = [
  { key: 'registration', label: 'Registration', color: '#338ced' },
  { key: 'triage', label: 'Triage', color: '#e76624' },
  { key: 'doctor', label: 'Waiting for doctor', color: '#00a888' },
];
const SURFACE = '#18181b';

const StageTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-lg shadow-xl text-sm space-y-1">
      <p className="font-medium text-zinc-100 mb-1">{row.urgency} urgency</p>
      {STAGES.map((s) => (
        <p key={s.key} className="flex items-center gap-2 text-zinc-400">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
          {s.label}: <span className="text-zinc-100 font-mono">{row[s.key]} min</span>
        </p>
      ))}
      <p className="text-zinc-300 pt-1 border-t border-zinc-800">Total: <span className="font-mono">{row.total} min</span></p>
    </div>
  );
};

// Where the ER wait goes, by urgency: average minutes in each stage, stacked to the total wait.
export const StageBreakdownChart = ({ data }) => (
  <ChartCard title="Where the ER wait goes" subtitle={`Average minutes per stage, by urgency · ${ER_BASELINE}`} isEmpty={!data?.length}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap="28%">
        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
        <XAxis dataKey="urgency" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} unit="m" />
        <Tooltip content={<StageTooltip />} cursor={{ fill: '#27272a', opacity: 0.4 }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#a1a1aa' }} />
        {STAGES.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            stackId="wait"
            fill={s.color}
            stroke={SURFACE}
            strokeWidth={2}
            radius={i === STAGES.length - 1 ? [4, 4, 0, 0] : 0}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  </ChartCard>
);
