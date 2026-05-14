import { apiCall } from './api';
import { generateId } from '../data/generators';

let alertsStore = [
  {
    id: generateId('ALT'),
    severity: 'Critical',
    message: 'ICU occupancy has reached 92%. Only 2 beds remaining.',
    departmentId: 'DEPT-002',
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 mins ago
  },
  {
    id: generateId('ALT'),
    severity: 'Warning',
    message: 'Emergency Department average wait time exceeds 45 minutes.',
    departmentId: 'DEPT-001',
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(), // 45 mins ago
  },
  {
    id: generateId('ALT'),
    severity: 'Info',
    message: 'Dr. Sharma has completed 12 consecutive hours on shift.',
    departmentId: 'DEPT-003',
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
  }
];

export const alertService = {
  getAlerts: async () => apiCall(() => [...alertsStore].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))),
  
  dismissAlert: async (id) => apiCall(() => {
    alertsStore = alertsStore.filter(a => a.id !== id);
    return { success: true };
  }),
  
  getRecommendations: async () => apiCall(() => {
    return [
      { id: 1, title: 'Transfer Stable Patients', description: 'Move 3 stable patients from ICU to General Ward A to free up critical capacity.', action: 'Review Candidates' },
      { id: 2, title: 'Call Backup Doctor', description: 'Emergency wait times are high. Call in on-call physician Dr. Mehta.', action: 'Send Alert' }
    ];
  })
};
