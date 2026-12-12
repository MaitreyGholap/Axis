import { useState, useEffect } from 'react';
import { WarningCircle, X } from '@phosphor-icons/react';
import { PageWrapper, PageSection } from '../components/layout/PageWrapper';
import { ResourceStats } from '../components/resources/ResourceStats';
import { BedMap } from '../components/resources/BedMap';
import { DoctorRoster } from '../components/resources/DoctorRoster';
import { AdmitModal } from '../components/resources/AdmitModal';
import { BedActionsDrawer } from '../components/resources/BedActionsDrawer';
import { resourceService } from '../services/resourceService';
import { patientService } from '../services/patientService';
import { useAuth } from '../hooks/useAuth';

const offDutyLast = (docs) => [...docs].sort((a, b) => (a.status === 'Off-Duty') - (b.status === 'Off-Duty'));

export const ResourcesPage = () => {
  const { can } = useAuth();
  const [beds, setBeds] = useState([]);
  const [bedSummary, setBedSummary] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedBed, setSelectedBed] = useState(null); // { bed, mode: 'admit' | 'occupied' }
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      resourceService.getBeds(),
      resourceService.getBedSummary(),
      resourceService.getDoctors(),
      patientService.getQueue(),
    ])
      .then(([bedsData, summaryData, docsData, queueData]) => {
        if (cancelled) return;
        setBeds(bedsData);
        setBedSummary(summaryData);
        setDoctors(offDutyLast(docsData));
        setQueue(queueData);
      })
      .catch((err) => console.error('Failed to load resources', err))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [refreshKey]);

  const refresh = () => setRefreshKey((k) => k + 1);

  const handleBedClick = (bed) => {
    setNotice('');
    if (bed.status === 'Occupied') setSelectedBed({ bed, mode: 'occupied' });
    else if (bed.status === 'Available' && can('bed:admit')) setSelectedBed({ bed, mode: 'admit' });
  };

  // Every bed action: close the panel and reload. If someone else got the bed first, say so.
  const act = async (action) => {
    try {
      await action();
      setSelectedBed(null);
    } catch (err) {
      setNotice(err.code === 'BED_TAKEN' ? 'That bed was just taken by someone else' : err.message);
      setSelectedBed(null);
    } finally {
      refresh();
    }
  };

  const freeBeds = beds.filter((b) => b.status === 'Available');
  const isClickable = (bed) => bed.status === 'Occupied' || (bed.status === 'Available' && can('bed:admit'));

  return (
    <PageWrapper className="flex flex-col h-[100dvh]">
      <PageSection className="mb-6 shrink-0">
        <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Resource Management</h1>
        <p className="text-sm text-zinc-500">
          Bed capacity, the waiting queue and staff on duty.
          {can('bed:admit') ? ' Click a free bed to admit a waiting patient.' : ''} Click an occupied bed for details.
        </p>
      </PageSection>

      {notice && (
        <div role="alert" className="mb-4 shrink-0 flex items-center justify-between gap-3 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3">
          <span className="flex items-center gap-2"><WarningCircle size={18} /> {notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss"><X size={16} /></button>
        </div>
      )}

      <PageSection className="shrink-0">
        <ResourceStats bedSummary={bedSummary} doctors={doctors} queue={queue} loading={loading} />
      </PageSection>

      <PageSection className="flex-1 min-h-0 flex flex-col lg:flex-row gap-6 pb-6">
        <div className="lg:w-7/12 xl:w-2/3 h-full min-h-[400px]">
          <BedMap beds={beds} onBedClick={handleBedClick} isClickable={isClickable} />
        </div>
        <div className="lg:w-5/12 xl:w-1/3 h-[500px] lg:h-full shrink-0">
          <DoctorRoster doctors={doctors} loading={loading} />
        </div>
      </PageSection>

      <AdmitModal
        key={`admit-${selectedBed?.bed.id}-${refreshKey}`}
        isOpen={selectedBed?.mode === 'admit'}
        bed={selectedBed?.bed}
        queue={queue}
        onClose={() => setSelectedBed(null)}
        onAdmit={(patientId) => act(() => patientService.admit(patientId, selectedBed.bed.id))}
      />
      <BedActionsDrawer
        key={`bed-${selectedBed?.bed.id}`}
        isOpen={selectedBed?.mode === 'occupied'}
        bed={selectedBed?.bed}
        freeBeds={freeBeds}
        onClose={() => setSelectedBed(null)}
        onTransfer={(patientId, bedId) => act(() => patientService.transfer(patientId, bedId))}
        onDischarge={(patientId) => act(() => patientService.discharge(patientId))}
      />
    </PageWrapper>
  );
};

export default ResourcesPage;
