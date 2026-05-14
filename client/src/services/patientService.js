import { apiCall } from './api';
import { mockPatients } from '../data/mockPatients';
import { generateId } from '../data/generators';

// In-memory data store for the simulation
let patientsStore = [...mockPatients];

export const patientService = {
  getAll: async (filters = {}) => {
    return apiCall(() => {
      let result = [...patientsStore];
      
      if (filters.search) {
        const query = filters.search.toLowerCase();
        result = result.filter(p => 
          p.name.toLowerCase().includes(query) || 
          p.id.toLowerCase().includes(query)
        );
      }
      
      if (filters.departmentId) {
        result = result.filter(p => p.departmentId === filters.departmentId);
      }
      
      if (filters.status) {
        result = result.filter(p => p.status === filters.status);
      }
      
      return result;
    });
  },
  
  getById: async (id) => {
    return apiCall(() => {
      const patient = patientsStore.find(p => p.id === id);
      if (!patient) throw new Error('Patient not found');
      return patient;
    });
  },
  
  create: async (patientData) => {
    return apiCall(() => {
      const newPatient = {
        ...patientData,
        id: generateId('PX'),
        status: patientData.status || 'Waiting',
        admissionDate: new Date().toISOString(),
      };
      
      patientsStore = [newPatient, ...patientsStore];
      return newPatient;
    });
  },
  
  update: async (id, updateData) => {
    return apiCall(() => {
      const index = patientsStore.findIndex(p => p.id === id);
      if (index === -1) throw new Error('Patient not found');
      
      patientsStore[index] = { ...patientsStore[index], ...updateData };
      return patientsStore[index];
    });
  },
  
  getQueue: async () => {
    return apiCall(() => {
      const waiting = patientsStore.filter(p => p.status === 'Waiting');
      
      // Sort by priority then wait time
      return waiting.sort((a, b) => {
        const pOrder = { 'High': 3, 'Medium': 2, 'Low': 1 };
        if (pOrder[a.priority] !== pOrder[b.priority]) {
          return pOrder[b.priority] - pOrder[a.priority];
        }
        return b.waitTime - a.waitTime; // higher wait time = higher priority
      });
    });
  }
};
