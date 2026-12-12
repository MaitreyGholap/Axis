import { Bed, Stethoscope, Users } from '@phosphor-icons/react';
import { AnimatedCounter } from '../shared/AnimatedCounter';
import { Skeleton } from '../shared/Skeleton';

const countBy = (list, key, value) => list.filter((x) => x[key] === value).length;

export const ResourceStats = ({ bedSummary, doctors = [], queue = [], loading }) => {
  if (loading || !bedSummary) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  const stats = [
    {
      label: 'Bed Capacity',
      icon: <Bed size={24} className="text-amber-500" />,
      value: bedSummary.total,
      substats: [
        { label: 'Available', value: bedSummary.available, color: 'text-emerald-500' },
        { label: 'Occupied', value: bedSummary.occupied, color: 'text-rose-500' },
        { label: 'Maint.', value: bedSummary.maintenance, color: 'text-zinc-500' }
      ]
    },
    {
      label: 'On-Duty Doctors',
      icon: <Stethoscope size={24} className="text-emerald-500" />,
      value: doctors.length - countBy(doctors, 'status', 'Off-Duty'),
      substats: [
        { label: 'Available', value: countBy(doctors, 'status', 'Available'), color: 'text-emerald-500' },
        { label: 'In-Surgery', value: countBy(doctors, 'status', 'In-Surgery'), color: 'text-rose-500' },
        { label: 'On-Break', value: countBy(doctors, 'status', 'On-Break'), color: 'text-amber-500' }
      ]
    },
    {
      label: 'Waiting Queue',
      icon: <Users size={24} className="text-blue-500" />,
      value: queue.length,
      substats: [
        { label: 'High', value: countBy(queue, 'priority', 'High'), color: 'text-rose-500' },
        { label: 'Medium', value: countBy(queue, 'priority', 'Medium'), color: 'text-amber-500' },
        { label: 'Low', value: countBy(queue, 'priority', 'Low'), color: 'text-zinc-400' }
      ]
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
      {stats.map((stat, i) => (
        <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800">
              {stat.icon}
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-zinc-500 uppercase tracking-wider">{stat.label}</p>
              <AnimatedCounter value={stat.value} className="text-4xl font-bold font-mono text-zinc-100 tracking-tight" />
            </div>
          </div>
          
          <div className="flex items-center justify-between pt-4 border-t border-zinc-800/50">
            {stat.substats.map((sub, j) => (
              <div key={j} className="text-center">
                <span className={`block text-lg font-mono font-bold ${sub.color}`}>{sub.value}</span>
                <span className="text-[10px] uppercase tracking-wider text-zinc-500">{sub.label}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
