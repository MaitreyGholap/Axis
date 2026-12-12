import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, ReferenceLine } from 'recharts';
import { ChartCard } from './ChartCard';

const Row = ({ label, value }) => (
  <div className="flex justify-between gap-6">
    <span className="text-zinc-400">{label}</span>
    <span className="text-zinc-100 font-mono">{value ?? '—'}</span>
  </div>
);

const EfficiencyTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-lg shadow-xl min-w-[220px] text-sm space-y-1.5">
      <p className="font-medium text-zinc-100 pb-1.5 border-b border-zinc-800">{d.department}</p>
      <Row label="Throughput score" value={`${d.throughput}/100`} />
      <Row label="Wait score" value={`${d.waitTimeScore}/100`} />
      <Row label="Beds in use" value={`${d.bedUtil}%`} />
      <Row label="Doctor load" value={d.docUtil === null ? null : `${d.docUtil}%`} />
    </div>
  );
};

// Inpatient departments only (OPD has no beds). Top-right = discharging at the expected pace with short ER waits.
// Scores are explained in analytics/axis_analytics/department_workload.py.
export const EfficiencyMatrix = ({ data }) => {
  const points = (data ?? []).filter((d) => d.throughput !== null && d.waitTimeScore !== null);
  return (
    <ChartCard
      title="Department efficiency"
      subtitle="Live, last 7 days · scores 0–100 · bubble size = beds in use"
      isEmpty={!points.length}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 28, right: 32, bottom: 24, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis type="number" dataKey="throughput" domain={[0, 100]} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false}
            label={{ value: 'Throughput score', position: 'bottom', fill: '#71717a', fontSize: 12, dy: 4 }} />
          <YAxis type="number" dataKey="waitTimeScore" domain={[0, 100]} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false}
            label={{ value: 'Wait score', angle: -90, position: 'insideLeft', fill: '#71717a', fontSize: 12, dx: 14 }} />
          <ZAxis type="number" dataKey="bedUtil" range={[60, 500]} domain={[0, 100]} />
          <ReferenceLine x={50} stroke="#3f3f46" />
          <ReferenceLine y={50} stroke="#3f3f46" />
          <Tooltip content={<EfficiencyTooltip />} cursor={{ strokeDasharray: '3 3', stroke: '#3f3f46' }} />
          <Scatter data={points} fill="#338ced" fillOpacity={0.55} stroke="#338ced" strokeWidth={2}>
            <LabelList dataKey="department" position="top" offset={10} fill="#a1a1aa" fontSize={10} />
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  );
};
