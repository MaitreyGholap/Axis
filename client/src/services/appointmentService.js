import { http } from './http';

const toBody = (a) => ({
  patientId: a.patientId,
  doctorId: a.doctorId,
  date: a.date,
  duration: a.duration,
  notes: a.notes ?? '',
  ...(a.status && { status: a.status }),
});

export const appointmentService = {
  getAll: () => http('/appointments'),
  getByDate: (date) => http(`/appointments?date=${date}`), // YYYY-MM-DD, India time
  create: (appointment) => http('/appointments', { method: 'POST', body: toBody(appointment) }),
  update: (id, appointment) => {
    const changes = toBody(appointment);
    delete changes.patientId; // an appointment keeps its patient
    return http(`/appointments/${id}`, { method: 'PATCH', body: changes });
  },
};
