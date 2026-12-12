import { http, query } from './http';

export const resourceService = {
  getDepartments: () => http('/departments'),
  getDoctors: (filters = {}) => http(`/doctors${query(filters)}`),
  getBeds: (filters = {}) => http(`/beds${query(filters)}`),
  getBedSummary: () => http('/beds/summary'),
};
