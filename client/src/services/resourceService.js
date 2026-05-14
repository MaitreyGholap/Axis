import { apiCall } from './api';
import { mockDepartments } from '../data/mockDepartments';
import { mockDoctors } from '../data/mockDoctors';
import { mockBeds } from '../data/mockBeds';
import { mockPatients } from '../data/mockPatients';

let bedsStore = [...mockBeds];
let doctorsStore = [...mockDoctors];

// Associate some occupied beds with admitted patients
const admittedPatients = mockPatients.filter(p => p.status === 'Admitted' || p.status === 'Critical');
let pIndex = 0;
bedsStore = bedsStore.map(bed => {
  if (bed.status === 'Occupied' && pIndex < admittedPatients.length) {
    const p = admittedPatients[pIndex++];
    return { ...bed, patientId: p.id, patientName: p.name };
  }
  return bed;
});

export const resourceService = {
  getDepartments: async () => apiCall(() => [...mockDepartments]),
  
  getDoctors: async (filters = {}) => apiCall(() => {
    let result = [...doctorsStore];
    if (filters.departmentId) {
      result = result.filter(d => d.departmentId === filters.departmentId);
    }
    return result;
  }),
  
  getBeds: async (filters = {}) => apiCall(() => {
    let result = [...bedsStore];
    if (filters.type) {
      result = result.filter(b => b.type === filters.type);
    }
    return result;
  }),
  
  getBedSummary: async () => apiCall(() => {
    const total = bedsStore.length;
    const occupied = bedsStore.filter(b => b.status === 'Occupied').length;
    const maintenance = bedsStore.filter(b => b.status === 'Maintenance').length;
    const available = total - occupied - maintenance;
    
    return { total, occupied, available, maintenance, utilizationRate: Math.round((occupied / total) * 100) };
  })
};
