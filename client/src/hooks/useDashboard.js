import { useEffect, useState } from 'react';
import { http } from '../services/http';

const POLL_MS = 30_000;

// Dashboard data from GET /api/dashboard, refreshed every 30 seconds while the page is open.
export const useDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await http('/dashboard');
        if (!cancelled) {
          setDashboardData(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err);
      }
    };
    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return {
    dashboardData,
    activities: dashboardData?.activities ?? [],
    isLoading: !dashboardData && !error,
    error,
  };
};
