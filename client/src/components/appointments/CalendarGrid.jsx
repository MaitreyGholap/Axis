import { useMemo } from 'react';

const HOURS = Array.from({ length: 11 }).map((_, i) => i + 8); // 8 AM to 6 PM
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const CalendarGrid = ({ appointments, currentWeekStart, onSlotClick, onAppointmentClick }) => {
  
  // Get array of Date objects for the current week
  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [currentWeekStart]);

  // Helper to place an appointment in the grid
  const getAppointmentStyle = (apt) => {
    const aptDate = new Date(apt.date);
    const hour = aptDate.getHours();
    const min = aptDate.getMinutes();
    
    // Position vertically based on start time (0 = 8am)
    const topOffset = ((hour - 8) * 60 + min) / 60 * 100; // 100px per hour
    const height = (apt.duration / 60) * 100; // 100px per hour

    return {
      top: `${topOffset}px`,
      height: `${height}px`,
      position: 'absolute',
      width: 'calc(100% - 8px)',
      left: '4px'
    };
  };

  const getDeptColor = (deptId) => {
    const colors = {
      'DEPT-001': 'bg-rose-500/20 border-rose-500/50 text-rose-500',
      'DEPT-002': 'bg-rose-500/20 border-rose-500/50 text-rose-500',
      'DEPT-003': 'bg-amber-500/20 border-amber-500/50 text-amber-500',
      'DEPT-004': 'bg-emerald-500/20 border-emerald-500/50 text-emerald-500',
    };
    return colors[deptId] || 'bg-amber-500/20 border-amber-500/50 text-amber-500';
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
      {/* Header Row */}
      <div className="flex border-b border-zinc-800 bg-zinc-950/50 shrink-0">
        <div className="w-16 shrink-0 border-r border-zinc-800" />
        {weekDates.map((date, i) => (
          <div key={i} className="flex-1 text-center py-3 border-r border-zinc-800 last:border-r-0">
            <p className="text-xs font-medium text-zinc-500 uppercase">{DAYS[i]}</p>
            <p className={`text-lg font-semibold ${date.toDateString() === new Date().toDateString() ? 'text-amber-500' : 'text-zinc-100'}`}>
              {date.getDate()}
            </p>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto relative">
        <div className="relative" style={{ height: `${HOURS.length * 100}px` }}>
          {/* Time lines & Background cells */}
          {HOURS.map((hour, i) => (
            <div key={hour} className="absolute w-full flex border-b border-zinc-800/50" style={{ top: `${i * 100}px`, height: '100px' }}>
              <div className="w-16 shrink-0 border-r border-zinc-800 flex justify-center pt-2">
                <span className="text-xs text-zinc-500 font-mono">{hour}:00</span>
              </div>
              {/* Clickable empty cells */}
              {weekDates.map((date, dayIndex) => {
                const cellDate = new Date(date);
                cellDate.setHours(hour, 0, 0, 0);
                return (
                  <div 
                    key={dayIndex} 
                    className="flex-1 border-r border-zinc-800 last:border-r-0 hover:bg-zinc-800/30 cursor-pointer transition-colors"
                    onClick={() => onSlotClick(cellDate)}
                  />
                );
              })}
            </div>
          ))}

          {/* Appointments */}
          {appointments.map(apt => {
            const aptDate = new Date(apt.date);
            // Find which column this belongs to
            const dayIndex = weekDates.findIndex(d => d.toDateString() === aptDate.toDateString());
            if (dayIndex === -1) return null; // Not in current week
            
            const hour = aptDate.getHours();
            if (hour < 8 || hour >= 19) return null; // Outside grid hours
            
            return (
              <div 
                key={apt.id}
                className="absolute"
                style={{ 
                  left: `calc(4rem + ${dayIndex * (100 / 7)}%)`, 
                  width: `${100 / 7}%`,
                  zIndex: 10
                }}
              >
                <div 
                  className={`rounded-md p-1 border cursor-pointer hover:brightness-110 transition-all overflow-hidden ${getDeptColor(apt.departmentId)}`}
                  style={getAppointmentStyle(apt)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAppointmentClick(apt);
                  }}
                >
                  <p className="text-xs font-semibold truncate leading-tight">{apt.patientName}</p>
                  <p className="text-[10px] truncate opacity-80">{apt.doctorName}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
