import { useState, useEffect } from 'react';
import { resourceService } from '../services/resourceService';
import { patientService } from '../services/patientService';
import { analyticsService } from '../services/analyticsService';
import { generateId } from '../data/generators';

export const useSimulatedUpdates = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Initial Data Fetch
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [bedSummary, patients, departments, trends] = await Promise.all([
          resourceService.getBedSummary(),
          patientService.getAll(),
          resourceService.getDepartments(),
          analyticsService.getTrends(7)
        ]);

        const activePatients = patients.filter(p => p.status === 'Admitted' || p.status === 'Critical').length;
        const waitingPatients = patients.filter(p => p.status === 'Waiting');
        const avgWaitTime = waitingPatients.reduce((sum, p) => sum + p.waitTime, 0) / (waitingPatients.length || 1);

        setDashboardData({
          metrics: {
            activePatients,
            activePatientsDelta: 4,
            bedOccupancy: bedSummary.utilizationRate,
            bedOccupancyDelta: 2,
            avgWaitTime,
            avgWaitTimeDelta: -5, // Negative is good for wait time
            doctorUtil: 78,
            doctorUtilDelta: 3,
            dailyAdmissions: 45,
            dailyAdmissionsDelta: 12,
            dailyDischarges: 38,
            dailyDischargesDelta: 5
          },
          flowData: trends,
          departmentData: departments
        });

        // Generate some initial activities
        setActivities([
          { id: generateId('ACT'), type: 'Admission', message: 'New critical patient admitted to ICU', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
          { id: generateId('ACT'), type: 'Alert', message: 'Emergency Department wait time high', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString() },
          { id: generateId('ACT'), type: 'Discharge', message: 'Patient discharged from Orthopedics', timestamp: new Date(Date.now() - 1000 * 60 * 42).toISOString() }
        ]);

      } catch (error) {
        console.error("Error fetching initial dashboard data", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInitialData();
  }, []);

  // Simulation Loop
  useEffect(() => {
    if (isLoading || !dashboardData) return;

    const interval = setInterval(() => {
      // Create a copy of the current state
      setDashboardData(prev => {
        if (!prev) return prev;
        
        const next = { ...prev };
        const roll = Math.random();
        
        // Randomly simulate an event
        if (roll > 0.8) {
          // Simulate Admission
          next.metrics.activePatients += 1;
          next.metrics.dailyAdmissions += 1;
          
          if (next.metrics.bedOccupancy < 100) {
            next.metrics.bedOccupancy += 0.5; // Rough estimate for a 200 bed hospital
          }

          addActivity('Admission', 'New patient admitted to General Ward');
        } else if (roll > 0.6) {
          // Simulate Discharge
          if (next.metrics.activePatients > 0) {
            next.metrics.activePatients -= 1;
            next.metrics.dailyDischarges += 1;
            next.metrics.bedOccupancy -= 0.5;
            
            addActivity('Discharge', 'Patient discharged and bed freed');
          }
        } else if (roll > 0.4) {
          // Wait time changes
          const waitChange = Math.random() > 0.5 ? 2 : -2;
          next.metrics.avgWaitTime = Math.max(0, next.metrics.avgWaitTime + waitChange);
        }

        return next;
      });
    }, 8000); // Trigger every 8 seconds

    return () => clearInterval(interval);
  }, [isLoading]);

  const addActivity = (type, message) => {
    setActivities(prev => {
      const newActivity = {
        id: generateId('ACT'),
        type,
        message,
        timestamp: new Date().toISOString()
      };
      // Keep only last 20 activities
      return [newActivity, ...prev].slice(0, 20);
    });
  };

  return { dashboardData, activities, isLoading };
};
