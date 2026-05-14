import { Clock, User, ArrowRight } from '@phosphor-icons/react';
import { Badge } from '../shared/Badge';

export const TodaysList = ({ appointments }) => {
  // Sort chronologically
  const sorted = [...appointments].sort((a, b) => new Date(a.date) - new Date(b.date));
  
  const getStatusBadge = (status) => {
    switch(status) {
      case 'In-Progress': return 'warning';
      case 'Scheduled': return 'neutral';
      case 'Completed': return 'success';
      case 'Cancelled': return 'critical';
      default: return 'neutral';
    }
  };

  const formatTime = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl h-full flex flex-col">
      <div className="px-5 py-4 border-b border-zinc-800 shrink-0">
        <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">Today's Schedule</h3>
        <p className="text-sm text-zinc-500">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {sorted.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-sm text-zinc-500">
            No appointments today
          </div>
        ) : (
          sorted.map(apt => (
            <div key={apt.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 hover:border-zinc-700 transition-colors group">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2 text-zinc-300 font-mono text-sm font-semibold">
                  <Clock size={16} className="text-amber-500" />
                  {formatTime(apt.date)}
                </div>
                <Badge variant={getStatusBadge(apt.status)}>{apt.status}</Badge>
              </div>
              
              <h4 className="text-zinc-100 font-medium truncate mb-1">{apt.patientName}</h4>
              <p className="text-xs text-zinc-500 truncate mb-4">with {apt.doctorName}</p>
              
              {apt.status === 'Scheduled' && (
                <div className="flex justify-between border-t border-zinc-800 pt-3">
                  <button className="text-xs font-medium text-rose-500 hover:text-rose-400 transition-colors">Cancel</button>
                  <button className="text-xs font-medium text-amber-500 hover:text-amber-400 transition-colors flex items-center gap-1">
                    Start <ArrowRight size={12} weight="bold" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
