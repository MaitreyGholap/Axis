import { http, query } from './http';

export const patientService = {
  getAll: (filters = {}) => http(`/patients${query(filters)}`),
  getById: (id) => http(`/patients/${id}`),
  getQueue: () => http('/patients/queue'),
  create: (patient) => http('/patients', { method: 'POST', body: patient }),
  // Doctors and admins can change status (Admitted/Critical), priority, vitals, doctor and condition.
  update: (id, changes) => http(`/patients/${id}`, { method: 'PATCH', body: changes }),
  admit: (id, bedId) => http(`/patients/${id}/admit`, { method: 'POST', body: { bedId } }),
  transfer: (id, bedId) => http(`/patients/${id}/transfer`, { method: 'POST', body: { bedId } }),
  discharge: (id) => http(`/patients/${id}/discharge`, { method: 'POST' }),
};
