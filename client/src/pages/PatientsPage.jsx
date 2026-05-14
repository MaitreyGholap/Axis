import { useState, useEffect } from 'react';
import { PageWrapper, PageSection } from '../components/layout/PageWrapper';
import { PatientTable } from '../components/patients/PatientTable';
import { PatientQueue } from '../components/patients/PatientQueue';
import { PatientDrawer } from '../components/patients/PatientDrawer';
import { PatientForm } from '../components/patients/PatientForm';
import { Button } from '../components/shared/Button';
import { Input } from '../components/shared/Input';
import { patientService } from '../services/patientService';
import { MagnifyingGlass, UserPlus, List, GridFour } from '@phosphor-icons/react';

export const PatientsPage = () => {
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'queue'
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  
  const [sortConfig, setSortConfig] = useState({ key: 'admissionDate', direction: 'desc' });

  const fetchPatients = async () => {
    setLoading(true);
    try {
      if (viewMode === 'queue') {
        const data = await patientService.getQueue();
        setPatients(data);
      } else {
        const data = await patientService.getAll({ search: searchQuery });
        // Apply client-side sorting
        const sortedData = [...data].sort((a, b) => {
          if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
          if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
          return 0;
        });
        setPatients(sortedData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, [viewMode, searchQuery, sortConfig]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleRowClick = (patient) => {
    setSelectedPatient(patient);
    setIsDrawerOpen(true);
  };

  const handleFormSuccess = () => {
    setIsFormOpen(false);
    fetchPatients();
  };

  return (
    <PageWrapper>
      <PageSection className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Patient Management</h1>
          <p className="text-sm text-zinc-500">Manage records, registrations, and waiting queues.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-zinc-900 border border-zinc-800 rounded-lg p-1">
            <button 
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-zinc-800 text-amber-500' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <List size={20} />
            </button>
            <button 
              onClick={() => setViewMode('queue')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'queue' ? 'bg-zinc-800 text-amber-500' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <GridFour size={20} />
            </button>
          </div>
          <Button onClick={() => setIsFormOpen(true)} className="gap-2">
            <UserPlus size={18} weight="bold" />
            <span>New Patient</span>
          </Button>
        </div>
      </PageSection>

      {viewMode === 'list' && (
        <PageSection className="mb-6 flex flex-col sm:flex-row gap-4 justify-between items-end">
          <div className="relative w-full sm:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MagnifyingGlass size={18} className="text-zinc-500" />
            </div>
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 text-sm text-zinc-200 rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
            />
          </div>
        </PageSection>
      )}

      <PageSection>
        {viewMode === 'list' ? (
          <PatientTable 
            patients={patients} 
            loading={loading} 
            onRowClick={handleRowClick}
            sortConfig={sortConfig}
            onSort={handleSort}
          />
        ) : (
          <PatientQueue 
            patients={patients} 
            loading={loading} 
            onRowClick={handleRowClick} 
          />
        )}
      </PageSection>

      <PatientDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        patient={selectedPatient} 
      />
      
      <PatientForm 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        onSuccess={handleFormSuccess} 
      />
    </PageWrapper>
  );
};

export default PatientsPage;
