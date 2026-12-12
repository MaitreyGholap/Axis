import { useEffect, useState } from 'react';
import { analyticsService } from '../services/analyticsService';

const REFRESH_MS = 60_000;

// "Analytics updated 12 min ago": when the hourly Python job last finished successfully.
export const useAnalyticsStatus = () => {
  const [updatedAt, setUpdatedAt] = useState(undefined); // undefined = loading, null = never
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    const load = () => analyticsService.status()
      .then((s) => { if (!cancelled) setUpdatedAt(s.updatedAt); })
      .catch(() => {});
    load();
    const timer = setInterval(() => { setNow(Date.now()); load(); }, REFRESH_MS);
    return () => { cancelled = true; clearInterval(timer); };
  }, []);

  if (updatedAt === undefined) return { label: '', updatedAt };
  if (updatedAt === null) return { label: 'Analytics never run', updatedAt };
  const minutes = Math.max(0, Math.round((now - new Date(updatedAt).getTime()) / 60_000));
  const ago = minutes < 1 ? 'just now'
    : minutes < 60 ? `${minutes} min ago`
      : `${Math.round(minutes / 60)} h ago`;
  return { label: `Analytics updated ${ago}`, updatedAt };
};
