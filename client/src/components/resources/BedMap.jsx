import { useMemo } from 'react';
import { Bed } from '@phosphor-icons/react';

export const BedMap = ({ beds, onBedClick, isClickable = () => true }) => {
  // Group beds by ward
  const wards = useMemo(() => {
    if (!beds) return [];
    const grouped = beds.reduce((acc, bed) => {
      if (!acc[bed.ward]) acc[bed.ward] = [];
      acc[bed.ward].push(bed);
      return acc;
    }, {});
    
    return Object.entries(grouped).map(([name, bedsList]) => ({
      name,
      beds: bedsList
    }));
  }, [beds]);

  const getBedColor = (status) => {
    switch(status) {
      case 'Available': return 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/20';
      case 'Occupied': return 'bg-rose-500/10 border-rose-500/30 text-rose-500 hover:bg-rose-500/20';
      case 'Maintenance': return 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:bg-zinc-700';
      default: return 'bg-zinc-800 border-zinc-700 text-zinc-500';
    }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-6 shrink-0">
        <div>
          <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">Facility Bed Map</h3>
          <p className="text-sm text-zinc-500">Live occupancy status across wards.</p>
        </div>
        <div className="flex gap-4 text-xs font-medium text-zinc-400">
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500"/> Available</div>
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-rose-500"/> Occupied</div>
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-zinc-600"/> Maint.</div>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto pr-2 space-y-8">
        {wards.map((ward) => (
          <div key={ward.name}>
            <div className="flex items-center justify-between mb-3 border-b border-zinc-800/50 pb-2">
              <h4 className="text-sm font-semibold text-zinc-300">{ward.name}</h4>
              <span className="text-xs text-zinc-500 font-mono">
                {ward.beds.filter(b => b.status === 'Occupied').length} / {ward.beds.length}
              </span>
            </div>
            
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-8 xl:grid-cols-12 gap-2">
              {ward.beds.map(bed => (
                <button
                  type="button"
                  key={bed.id}
                  disabled={!isClickable(bed)}
                  onClick={() => onBedClick && onBedClick(bed)}
                  className={`flex flex-col items-center justify-center p-2 rounded-lg border transition-colors group enabled:cursor-pointer disabled:cursor-default ${getBedColor(bed.status)}`}
                  title={`${bed.id} - ${bed.status}${bed.patientName ? ` (${bed.patientName})` : ''}`}
                >
                  <Bed size={20} weight={bed.status === 'Occupied' ? 'fill' : 'regular'} className="mb-1" />
                  <span className="text-[9px] font-mono font-medium opacity-80 group-hover:opacity-100">{bed.id.split('-')[1]}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
