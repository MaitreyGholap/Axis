import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { motion } from 'framer-motion';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg shadow-xl">
        <p className="text-sm font-medium text-zinc-100 mb-2">Wait Time: {data.bucket}</p>
        <div className="flex items-center gap-2 text-sm">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: payload[0].color }} />
          <span className="text-zinc-400">Patients:</span>
          <span className="text-zinc-100 font-mono">{data.count}</span>
        </div>
      </div>
    );
  }
  return null;
};

export const WaitTimeChart = ({ data }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6"
    >
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">Wait Time Distribution</h3>
        <p className="text-sm text-zinc-500">ER visits by total wait · ER baseline · simulated public dataset (2024)</p>
      </div>
      
      <div className="flex-1 min-h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
            <XAxis 
              dataKey="bucket" 
              stroke="#52525b" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false} 
              dy={10}
            />
            <YAxis 
              stroke="#52525b" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false} 
              tickFormatter={(value) => `${value}`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#27272a', opacity: 0.4 }} />
            <Bar 
              dataKey="count" 
              radius={[4, 4, 0, 0]} 
              barSize={40}
              animationDuration={1500}
            >
              {data && data.map((entry, index) => {
                // Color based on wait time severity
                let color = '#059669'; // Emerald for short waits
                if (entry.bucket === '30-45m' || entry.bucket === '45-60m') color = '#f59e0b'; // Amber for medium waits
                else if (entry.bucket === '60m+') color = '#e11d48'; // Rose for long waits
                
                return <Cell key={`cell-${index}`} fill={color} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};
