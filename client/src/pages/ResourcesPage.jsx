import { useState, useEffect } from 'react';
import { PageWrapper, PageSection } from '../components/layout/PageWrapper';
import { ResourceStats } from '../components/resources/ResourceStats';
import { BedMap } from '../components/resources/BedMap';
import { DoctorRoster } from '../components/resources/DoctorRoster';
import { resourceService } from '../services/resourceService';

export const ResourcesPage = () => {
  const [beds, setBeds] = useState([]);
  const [bedSummary, setBedSummary] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [bedsData, summaryData, docsData] = await Promise.all([
          resourceService.getBeds(),
          resourceService.getBedSummary(),
          resourceService.getDoctors()
        ]);
        
        setBeds(bedsData);
        setBedSummary(summaryData);
        
        // Sort doctors to show available/in-surgery first, off-duty last
        const sortedDocs = [...docsData].sort((a, b) => {
          if (a.status === 'Off-Duty' && b.status !== 'Off-Duty') return 1;
          if (a.status !== 'Off-Duty' && b.status === 'Off-Duty') return -1;
          return 0;
        });
        
        setDoctors(sortedDocs);
      } catch (err) {
        console.error("Failed to load resources", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <PageWrapper className="flex flex-col h-[100dvh]">
      <PageSection className="mb-6 shrink-0">
        <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Resource Management</h1>
        <p className="text-sm text-zinc-500">Monitor bed capacity, equipment, and staff deployment.</p>
      </PageSection>

      <PageSection className="shrink-0">
        <ResourceStats bedSummary={bedSummary} loading={loading} />
      </PageSection>

      <PageSection className="flex-1 min-h-0 flex flex-col lg:flex-row gap-6 pb-6">
        <div className="lg:w-7/12 xl:w-2/3 h-full min-h-[400px]">
          <BedMap beds={beds} />
        </div>
        <div className="lg:w-5/12 xl:w-1/3 h-[500px] lg:h-full shrink-0">
          <DoctorRoster doctors={doctors} loading={loading} />
        </div>
      </PageSection>
    </PageWrapper>
  );
};

export default ResourcesPage;
