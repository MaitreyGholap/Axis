import { useState, useEffect } from 'react';
import { PageWrapper, PageSection } from '../components/layout/PageWrapper';
import { WaitTimeChart } from '../components/analytics/WaitTimeChart';
import { EfficiencyMatrix } from '../components/analytics/EfficiencyMatrix';
import { PatientFlowChart } from '../components/dashboard/PatientFlowChart';
import { analyticsService } from '../services/analyticsService';
import { Skeleton } from '../components/shared/Skeleton';

export const AnalyticsPage = () => {
  const [loading, setLoading] = useState(true);
  const [trends, setTrends] = useState([]);
  const [waitDistribution, setWaitDistribution] = useState([]);
  const [efficiencyData, setEfficiencyData] = useState([]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const [trendsData, waitData, effData] = await Promise.all([
          analyticsService.getTrends(14), // Get 14 days for deep analytics
          analyticsService.getWaitTimeDistribution(),
          analyticsService.getDeptEfficiency()
        ]);
        
        setTrends(trendsData);
        setWaitDistribution(waitData);
        setEfficiencyData(effData);
      } catch (err) {
        console.error("Failed to load analytics", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  return (
    <PageWrapper className="flex flex-col h-[100dvh]">
      <PageSection className="mb-6 shrink-0">
        <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Performance Analytics</h1>
        <p className="text-sm text-zinc-500">Historical trends, wait time distributions, and department efficiency matrices.</p>
      </PageSection>

      <PageSection className="flex-1 overflow-y-auto pb-6 space-y-6">
        {loading ? (
          <>
            <Skeleton className="h-[400px] w-full" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Skeleton className="h-[400px] w-full" />
              <Skeleton className="h-[400px] w-full" />
            </div>
          </>
        ) : (
          <>
            <div className="h-[400px]">
              <PatientFlowChart data={trends} />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[400px]">
              <WaitTimeChart data={waitDistribution} />
              <EfficiencyMatrix data={efficiencyData} />
            </div>
          </>
        )}
      </PageSection>
    </PageWrapper>
  );
};

export default AnalyticsPage;
