import { http } from './http';

export const analyticsService = {
  // Live: admissions and discharges per day, straight from the patients table.
  getTrends: (days = 7) => http(`/analytics/trends?days=${days}`),
  // Computed by the hourly Python job. { data: null, computedAt: null } until it has run once.
  get: (key) => http(`/analytics/${key}`),
  getWaitTimeDistribution: async () => (await http('/analytics/wait_distribution')).data ?? [],
  getDeptEfficiency: async () => (await http('/analytics/dept_efficiency')).data ?? [],
};
