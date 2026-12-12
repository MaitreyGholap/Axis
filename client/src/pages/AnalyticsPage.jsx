import { useState, useEffect } from 'react';
import { PageWrapper, PageSection } from '../components/layout/PageWrapper';
import { WaitTimeChart } from '../components/analytics/WaitTimeChart';
import { EfficiencyMatrix } from '../components/analytics/EfficiencyMatrix';
import { StageBreakdownChart } from '../components/analytics/StageBreakdownChart';
import { WaitHeatmap } from '../components/analytics/WaitHeatmap';
import { NurseRatioChart } from '../components/analytics/NurseRatioChart';
import { ChartCard } from '../components/analytics/ChartCard';
import { PatientFlowChart } from '../components/dashboard/PatientFlowChart';
import { analyticsService } from '../services/analyticsService';
import { Skeleton } from '../components/shared/Skeleton';

// Results written by the hourly Python job (analytics/axis_analytics/run.py).
const KEYS = ['wait_distribution', 'dept_efficiency', 'wait_by_urgency_stage', 'wait_heatmap', 'nurse_ratio_effect'];

export const AnalyticsPage = () => {
  const [loading, setLoading] = useState(true);
  const [trends, setTrends] = useState([]);
  const [results, setResults] = useState({});

  useEffect(() => {
    let cancelled = false;
    Promise.all([analyticsService.getTrends(14), ...KEYS.map((k) => analyticsService.get(k))])
      .then(([trendsData, ...computed]) => {
        if (cancelled) return;
        setTrends(trendsData);
        setResults(Object.fromEntries(KEYS.map((k, i) => [k, computed[i].data])));
      })
      .catch((err) => console.error('Failed to load analytics', err))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <PageWrapper className="flex flex-col h-[100dvh]">
      <PageSection className="mb-6 shrink-0">
        <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Performance Analytics</h1>
        <p className="text-sm text-zinc-500">
          Live patient flow and department efficiency, plus ER wait patterns from a public 5,000-visit dataset.
        </p>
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
              <PatientFlowChart data={trends} subtitle="Admissions vs discharges per day (last 14 days) · live" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[400px]">
              <EfficiencyMatrix data={results.dept_efficiency} />
              <StageBreakdownChart data={results.wait_by_urgency_stage} />
            </div>

            <div className="h-[420px]">
              <WaitHeatmap data={results.wait_heatmap} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[360px]">
              {results.wait_distribution?.length
                ? <WaitTimeChart data={results.wait_distribution} />
                : <ChartCard title="Wait Time Distribution" isEmpty />}
              <NurseRatioChart data={results.nurse_ratio_effect} />
            </div>
          </>
        )}
      </PageSection>
    </PageWrapper>
  );
};

export default AnalyticsPage;
