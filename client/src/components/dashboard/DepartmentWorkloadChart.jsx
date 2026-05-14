import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { motion } from 'framer-motion';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg shadow-xl">
        <p className="text-sm font-medium text-zinc-100 mb-2">{data.name}</p>
        <div className="space-y-1">
          <div className="flex justify-between gap-4 text-sm">
            <span className="text-zinc-400">Current Load:</span>
            <span className="text-zinc-100 font-mono">{data.currentLoad}</span>
          </div>
          <div className="flex justify-between gap-4 text-sm">
            <span className="text-zinc-400">Capacity:</span>
            <span className="text-zinc-100 font-mono">{data.capacity}</span>
          </div>
          <div className="flex justify-between gap-4 text-sm pt-1 mt-1 border-t border-zinc-800">
            <span className="text-zinc-400">Utilization:</span>
            <span className="text-zinc-100 font-mono font-bold">{Math.round((data.currentLoad / data.capacity) * 100)}%</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export const DepartmentWorkloadChart = ({ data }) => {
  
  // Transform data for the chart, calculating utilization %
  const chartData = data.map(dept => {
    const utilization = (dept.currentLoad / dept.capacity) * 100;
    return {
      ...dept,
      utilization,
    };
  }).sort((a, b) => b.utilization - a.utilization); // Sort by highest load

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
      className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">Department Load</h3>
          <p className="text-sm text-zinc-500">Current capacity utilization</p>
        </div>
      </div>
      
      <div className="flex-1 min-h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={true} vertical={false} />
            <XAxis 
              type="number" 
              domain={[0, 100]} 
              stroke="#52525b" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false}
              tickFormatter={(value) => `${value}%`}
            />
            <YAxis 
              type="category" 
              dataKey="name" 
              stroke="#a1a1aa" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false}
              width={100}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#27272a', opacity: 0.4 }} />
            <Bar 
              dataKey="utilization" 
              radius={[0, 4, 4, 0]} 
              barSize={16}
              animationDuration={1500}
            >
              {chartData.map((entry, index) => {
                let color = '#059669'; // Emerald
                if (entry.utilization >= 90) color = '#e11d48'; // Rose
                else if (entry.utilization >= 75) color = '#f59e0b'; // Amber
                
                return <Cell key={`cell-${index}`} fill={color} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};
