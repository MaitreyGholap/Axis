import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartCard, ER_BASELINE } from './ChartCard';

const NurseTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-lg shadow-xl text-sm">
      <p className="text-zinc-100 font-medium">{row.ratio} patient{row.ratio > 1 ? 's' : ''} per nurse</p>
      <p className="text-zinc-400">Average wait: <span className="text-zinc-100 font-mono">{row.avgWait} min</span></p>
    </div>
  );
};

// More patients per nurse -> longer waits. One series, so no legend.
export const NurseRatioChart = ({ data }) => (
  <ChartCard title="Staffing vs waiting" subtitle={`Average ER wait by patients per nurse · ${ER_BASELINE}`} isEmpty={!data?.length}>
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
        <XAxis dataKey="ratio" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(r) => `1:${r}`} />
        <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} unit="m" />
        <Tooltip content={<NurseTooltip />} cursor={{ stroke: '#52525b', strokeWidth: 1 }} />
        <Line type="monotone" dataKey="avgWait" stroke="#338ced" strokeWidth={2}
          dot={{ r: 4, fill: '#338ced', stroke: '#18181b', strokeWidth: 2 }} activeDot={{ r: 6 }} />
      </LineChart>
    </ResponsiveContainer>
  </ChartCard>
);
