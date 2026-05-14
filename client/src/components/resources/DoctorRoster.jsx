import { Table } from '../shared/Table';
import { Badge } from '../shared/Badge';

export const DoctorRoster = ({ doctors, loading }) => {
  const getStatusBadge = (status) => {
    switch(status) {
      case 'Available': return 'success';
      case 'In-Surgery': return 'critical';
      case 'On-Break': return 'warning';
      case 'Off-Duty': return 'neutral';
      default: return 'neutral';
    }
  };

  const columns = [
    { 
      key: 'name', 
      header: 'Doctor', 
      width: '1.5fr',
      render: (d) => (
        <div className="flex flex-col">
          <span className="font-medium text-zinc-100">{d.name}</span>
          <span className="text-xs text-zinc-500 font-mono">{d.id}</span>
        </div>
      )
    },
    { 
      key: 'specialization', 
      header: 'Specialization', 
      width: '1.5fr',
      render: (d) => <span className="text-zinc-300">{d.specialization}</span>
    },
    { 
      key: 'status', 
      header: 'Status', 
      width: '1fr',
      render: (d) => <Badge variant={getStatusBadge(d.status)}>{d.status}</Badge>
    },
    { 
      key: 'patientLoad', 
      header: 'Load', 
      width: '80px',
      render: (d) => (
        <span className={`font-mono font-medium ${d.patientLoad > 10 ? 'text-amber-500' : 'text-zinc-400'}`}>
          {d.patientLoad}
        </span>
      )
    },
    { 
      key: 'shift', 
      header: 'Shift', 
      width: '1fr',
      render: (d) => <span className="text-zinc-400 text-xs font-mono">{d.shift.start} - {d.shift.end}</span>
    }
  ];

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl h-full flex flex-col overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-800 shrink-0 bg-zinc-950/30">
        <h3 className="text-lg font-semibold text-zinc-100 tracking-tight">Active Roster</h3>
        <p className="text-sm text-zinc-500">Current shift staff availability.</p>
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="h-full overflow-y-auto">
          {/* We wrap the Table so it inherits the container's styles without drawing its own outer border again */}
          <div className="[&>div]:border-0 [&>div]:rounded-none">
            <Table columns={columns} data={doctors} loading={loading} />
          </div>
        </div>
      </div>
    </div>
  );
};
