import { useDashboard } from '../hooks/useDashboard';
import { PageWrapper, PageSection } from '../components/layout/PageWrapper';
import { MetricsRow } from '../components/dashboard/MetricsRow';
import { PatientFlowChart } from '../components/dashboard/PatientFlowChart';
import { DepartmentWorkloadChart } from '../components/dashboard/DepartmentWorkloadChart';
import { ActivityFeed } from '../components/dashboard/ActivityFeed';
import { Skeleton } from '../components/shared/Skeleton';

export const DashboardPage = () => {
  const { dashboardData, activities, isLoading, error } = useDashboard();

  if (error && !dashboardData) {
    return (
      <PageWrapper>
        <p className="text-sm text-rose-400">Could not load the dashboard: {error.message}</p>
      </PageWrapper>
    );
  }

  if (isLoading || !dashboardData) {
    return (
      <PageWrapper>
        <div className="mb-8 grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2"><Skeleton className="h-[400px] w-full" /></div>
          <div className="lg:col-span-1"><Skeleton className="h-[400px] w-full" /></div>
        </div>
        <div className="h-[300px]">
          <Skeleton className="h-full w-full" />
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <PageSection>
        <MetricsRow data={dashboardData.metrics} />
      </PageSection>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6 h-[450px]">
        <div className="lg:col-span-2 h-full">
          <PatientFlowChart data={dashboardData.flowData} />
        </div>
        <div className="lg:col-span-1 h-full">
          <DepartmentWorkloadChart data={dashboardData.departmentData} />
        </div>
      </div>

      <div className="h-[350px]">
        <ActivityFeed activities={activities} />
      </div>
    </PageWrapper>
  );
};

export default DashboardPage;
