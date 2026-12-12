import { http } from './http';

export const alertService = {
  getAlerts: () => http('/alerts'),
  dismissAlert: (id) => http(`/alerts/${id}/dismiss`, { method: 'POST' }),
  getRecommendations: () => http('/alerts/recommendations'),
};
