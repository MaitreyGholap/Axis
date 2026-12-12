import { useState, useEffect } from 'react';
import { PageWrapper, PageSection } from '../components/layout/PageWrapper';
import { AlertList } from '../components/alerts/AlertList';
import { ActionableRecommendations } from '../components/alerts/ActionableRecommendations';
import { alertService } from '../services/alertService';
import { Skeleton } from '../components/shared/Skeleton';
import { BellRinging } from '@phosphor-icons/react';
import { useAuth } from '../hooks/useAuth';

export const AlertsPage = () => {
  const { can } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [alertsData, recsData] = await Promise.all([
          alertService.getAlerts(),
          alertService.getRecommendations()
        ]);
        
        setAlerts(alertsData);
        setRecommendations(recsData);
      } catch (err) {
        console.error("Failed to load alerts", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleDismiss = async (id) => {
    // Optimistic update
    setAlerts(prev => prev.filter(a => a.id !== id));
    try {
      await alertService.dismissAlert(id);
    } catch (err) {
      console.error("Failed to dismiss alert", err);
      alertService.getAlerts().then(setAlerts).catch(console.error); // put it back
    }
  };

  return (
    <PageWrapper className="flex flex-col h-[100dvh]">
      <PageSection className="flex items-center gap-3 mb-8 shrink-0">
        <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-center">
          <BellRinging size={24} className="text-amber-500" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-zinc-100 tracking-tight">Active Alerts</h1>
          <p className="text-sm text-zinc-500">Alerts raised by the hourly analytics job, and what to do about them.</p>
        </div>
      </PageSection>

      <PageSection className="flex-1 min-h-0 flex flex-col lg:flex-row gap-8 pb-6">
        <div className="lg:w-2/3 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-zinc-100 uppercase tracking-wider">Prioritized Inbox</h2>
            {alerts.length > 0 && (
              <span className="text-xs bg-zinc-800 text-zinc-300 px-2 py-1 rounded-md font-mono">
                {alerts.length} Active
              </span>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2">
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </div>
            ) : (
              <AlertList alerts={alerts} onDismiss={can('alert:dismiss') ? handleDismiss : undefined} />
            )}
          </div>
        </div>

        <div className="lg:w-1/3 h-[400px] lg:h-full shrink-0">
          {loading ? (
            <Skeleton className="h-full w-full rounded-2xl" />
          ) : (
            <ActionableRecommendations recommendations={recommendations} />
          )}
        </div>
      </PageSection>
    </PageWrapper>
  );
};

export default AlertsPage;
