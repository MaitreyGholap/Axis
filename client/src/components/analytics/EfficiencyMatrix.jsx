import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { motion } from 'framer-motion';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg shadow-xl min-w-[200px]">
        <p className="text-sm font-medium text-zinc-100 mb-2 border-b border-zinc-800 pb-2">{data.department}</p>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400">Throughput:</span>
            <span className="text-zinc-100 font-mono">{data.throughput} pts/hr</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Wait Time Score:</span>
            <span className="text-zinc-100 font-mono">{data.waitTimeScore}/100</span>
          </div>
          <div className="flex justify-between pt-1 border-t border-zinc-800">
            <span className="text-zinc-400">Bed Util:</span>
            <span className="text-amber-500 font-mono">{data.bedUtil}%</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export const EfficiencyMatrix = ({ data }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
      className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6"
    >
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">Efficiency Matrix</h3>
        <p className="text-sm text-zinc-500">Throughput vs. Wait Time Score (Size = Bed Utilization)</p>
      </div>
      
      <div className="flex-1 min-h-[300px] w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis 
              type="number" 
              dataKey="throughput" 
              name="Throughput" 
              stroke="#52525b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              domain={[0, 100]}
              label={{ value: 'Throughput (Pts/Hr)', position: 'bottom', fill: '#71717a', fontSize: 12, dy: 15 }}
            />
            <YAxis 
              type="number" 
              dataKey="waitTimeScore" 
              name="Wait Time Score" 
              stroke="#52525b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              domain={[0, 100]}
              label={{ value: 'Wait Score (Higher is better)', angle: -90, position: 'left', fill: '#71717a', fontSize: 12, dx: -15 }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3', stroke: '#3f3f46' }} />
            <Scatter name="Departments" data={data}>
              {data && data.map((entry, index) => {
                // Size of the bubble based on bedUtil
                const size = (entry.bedUtil / 100) * 800; 
                // Color based on efficiency quadrant
                let color = '#059669'; // High throughput, high wait score (good)
                if (entry.throughput < 50 && entry.waitTimeScore < 50) color = '#e11d48'; // Low throughput, low wait score (bad)
                else if (entry.throughput < 50 || entry.waitTimeScore < 50) color = '#f59e0b'; // Mixed
                
                return (
                  <motion.circle 
                    key={`cell-${index}`}
                    initial={{ r: 0 }}
                    animate={{ r: Math.sqrt(size/Math.PI) * 2 }}
                    transition={{ duration: 1, delay: index * 0.1, type: 'spring' }}
                  >
                    <Cell fill={color} fillOpacity={0.6} stroke={color} strokeWidth={2} />
                  </motion.circle>
                );
              })}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
        
        {/* Quadrant Lines overlay */}
        <div className="absolute top-[20px] bottom-[20px] left-[0px] right-[20px] pointer-events-none">
          <div className="absolute top-1/2 left-0 w-full h-[1px] bg-zinc-500/20" />
          <div className="absolute top-0 left-[calc(50%+15px)] w-[1px] h-full bg-zinc-500/20" />
        </div>
      </div>
    </motion.div>
  );
};
