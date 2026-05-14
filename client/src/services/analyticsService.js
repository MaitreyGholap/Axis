import { apiCall } from './api';

export const analyticsService = {
  getTrends: async (days = 7) => apiCall(() => {
    // Generate mock trend data for the past 'days'
    const data = [];
    const today = new Date();
    
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      
      data.push({
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        admissions: Math.floor(Math.random() * 20) + 15,
        discharges: Math.floor(Math.random() * 18) + 12
      });
    }
    return data;
  }),
  
  getWaitTimeDistribution: async () => apiCall(() => {
    return [
      { bucket: '0-15m', count: 42 },
      { bucket: '15-30m', count: 28 },
      { bucket: '30-45m', count: 15 },
      { bucket: '45-60m', count: 8 },
      { bucket: '60m+', count: 3 }
    ];
  }),
  
  getDeptEfficiency: async () => apiCall(() => {
    return [
      { department: 'Emergency', throughput: 85, waitTimeScore: 60, bedUtil: 95, docUtil: 90 },
      { department: 'Cardiology', throughput: 70, waitTimeScore: 80, bedUtil: 85, docUtil: 75 },
      { department: 'Neurology', throughput: 65, waitTimeScore: 75, bedUtil: 70, docUtil: 80 },
      { department: 'Orthopedics', throughput: 75, waitTimeScore: 65, bedUtil: 90, docUtil: 85 },
      { department: 'Pediatrics', throughput: 90, waitTimeScore: 85, bedUtil: 60, docUtil: 70 }
    ];
  })
};
