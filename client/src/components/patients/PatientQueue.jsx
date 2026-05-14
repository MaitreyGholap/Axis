import { Clock, User } from '@phosphor-icons/react';
import { Skeleton } from '../shared/Skeleton';
import { EmptyState } from '../shared/EmptyState';

export const PatientQueue = ({ patients, loading, onRowClick }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (!patients || patients.length === 0) {
    return <EmptyState title="Queue Empty" message="No patients are currently waiting." />;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {patients.map(patient => (
        <div 
          key={patient.id}
          onClick={() => onRowClick && onRowClick(patient)}
          className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 hover:bg-zinc-800/50 hover:border-zinc-700 transition-colors cursor-pointer group flex flex-col h-full relative overflow-hidden"
        >
          {/* Priority visual indicator line */}
          <div className={`absolute top-0 left-0 w-full h-1 ${patient.priority === 'High' ? 'bg-rose-500' : patient.priority === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          
          <div className="flex justify-between items-start mb-4 mt-1">
            <span className="font-mono text-xs text-zinc-500">{patient.id}</span>
            <div className={`flex items-center gap-1.5 text-xs font-bold px-2 py-1 rounded-md bg-zinc-950 border border-zinc-800 ${patient.priority === 'High' ? 'text-rose-500' : patient.priority === 'Medium' ? 'text-amber-500' : 'text-emerald-500'}`}>
              <Clock size={14} weight="bold" />
              <span>{patient.waitTime}m</span>
            </div>
          </div>
          
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-zinc-100 group-hover:text-amber-500 transition-colors truncate mb-1">
              {patient.name}
            </h3>
            <p className="text-sm text-zinc-400 truncate mb-4">
              {patient.condition}
            </p>
          </div>
          
          <div className="flex items-center gap-2 pt-4 border-t border-zinc-800 text-xs text-zinc-500">
            <User size={14} />
            <span>{patient.age} yrs • {patient.gender}</span>
          </div>
        </div>
      ))}
    </div>
  );
};
