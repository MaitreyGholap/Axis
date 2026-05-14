import { Badge } from '../shared/Badge';
import { Table } from '../shared/Table';

export const PatientTable = ({ patients, loading, onRowClick, sortConfig, onSort }) => {
  const getStatusBadge = (status) => {
    switch(status) {
      case 'Critical': return 'critical';
      case 'Admitted': return 'warning';
      case 'Discharged': return 'success';
      default: return 'neutral'; // Waiting
    }
  };

  const columns = [
    { 
      key: 'id', 
      header: 'ID', 
      width: '100px',
      sortable: true,
      render: (p) => <span className="font-mono text-xs text-zinc-400">{p.id}</span> 
    },
    { 
      key: 'name', 
      header: 'Patient Name', 
      width: '2fr',
      sortable: true,
      render: (p) => (
        <div className="flex flex-col">
          <span className="font-medium text-zinc-100">{p.name}</span>
          <span className="text-xs text-zinc-500">{p.age} yrs • {p.gender}</span>
        </div>
      )
    },
    { 
      key: 'condition', 
      header: 'Condition', 
      width: '1.5fr',
      sortable: false,
      render: (p) => <span className="text-zinc-300 truncate">{p.condition}</span>
    },
    { 
      key: 'status', 
      header: 'Status', 
      width: '120px',
      sortable: true,
      render: (p) => <Badge variant={getStatusBadge(p.status)}>{p.status}</Badge>
    },
    { 
      key: 'admissionDate', 
      header: 'Admitted', 
      width: '1fr',
      sortable: true,
      render: (p) => <span className="text-zinc-400">{p.admissionDate ? new Date(p.admissionDate).toLocaleDateString() : '--'}</span>
    }
  ];

  return (
    <Table 
      columns={columns} 
      data={patients} 
      loading={loading} 
      onRowClick={onRowClick}
      sortColumn={sortConfig.key}
      sortDirection={sortConfig.direction}
      onSort={onSort}
      emptyMessage="No patients match your filters."
    />
  );
};
