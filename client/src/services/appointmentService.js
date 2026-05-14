import { apiCall } from './api';
import { generateId, randomBetween } from '../data/generators';
import { mockDoctors } from '../data/mockDoctors';
import { mockPatients } from '../data/mockPatients';

let appointmentsStore = [];

// Initialize some mock appointments
const initializeAppointments = () => {
  const today = new Date();
  
  for (let i = 0; i < 40; i++) {
    const doctor = mockDoctors[randomBetween(0, mockDoctors.length - 1)];
    const patient = mockPatients[randomBetween(0, mockPatients.length - 1)];
    
    // Distribute appointments over the current week
    const aptDate = new Date(today);
    aptDate.setDate(today.getDate() + randomBetween(-3, 3));
    aptDate.setHours(randomBetween(9, 17), randomBetween(0, 3) * 15, 0, 0);
    
    let status = 'Scheduled';
    if (aptDate < today) {
      status = Math.random() > 0.1 ? 'Completed' : 'Cancelled';
    } else if (aptDate.toDateString() === today.toDateString() && aptDate.getHours() === today.getHours()) {
      status = 'In-Progress';
    }

    appointmentsStore.push({
      id: generateId('APT'),
      doctorId: doctor.id,
      patientId: patient.id,
      patientName: patient.name,
      doctorName: doctor.name,
      departmentId: doctor.departmentId,
      date: aptDate.toISOString(),
      duration: 30, // minutes
      status,
      notes: ''
    });
  }
};

initializeAppointments();

export const appointmentService = {
  getAll: async () => apiCall(() => [...appointmentsStore]),
  
  getByDate: async (dateString) => apiCall(() => {
    const targetDate = new Date(dateString).toDateString();
    return appointmentsStore.filter(a => new Date(a.date).toDateString() === targetDate);
  }),
  
  create: async (data) => apiCall(() => {
    const newApt = {
      ...data,
      id: generateId('APT'),
      status: 'Scheduled'
    };
    appointmentsStore.push(newApt);
    return newApt;
  }),
  
  update: async (id, data) => apiCall(() => {
    const idx = appointmentsStore.findIndex(a => a.id === id);
    if (idx === -1) throw new Error('Appointment not found');
    appointmentsStore[idx] = { ...appointmentsStore[idx], ...data };
    return appointmentsStore[idx];
  })
};
