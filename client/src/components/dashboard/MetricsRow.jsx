import { StatMetric } from './StatMetric';

export const MetricsRow = ({ data }) => {
  if (!data) return null;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-y-6 border-b border-zinc-800 pb-8 mb-8">
      <StatMetric 
        label="Active Patients" 
        value={data.activePatients} 
        delta={data.activePatientsDelta} 
        isPositiveGood={false}
      />
      <StatMetric 
        label="Bed Occupancy" 
        value={data.bedOccupancy} 
        delta={data.bedOccupancyDelta} 
        format="percent"
        isPositiveGood={false}
      />
      <StatMetric 
        label="Avg Wait Time" 
        value={data.avgWaitTime} 
        delta={data.avgWaitTimeDelta} 
        format="time"
        isPositiveGood={false}
      />
      <StatMetric 
        label="Doctor Util." 
        value={data.doctorUtil} 
        delta={data.doctorUtilDelta} 
        format="percent"
        isPositiveGood={true}
      />
      <StatMetric 
        label="Daily Admissions" 
        value={data.dailyAdmissions} 
        delta={data.dailyAdmissionsDelta} 
        isPositiveGood={false}
      />
      <StatMetric 
        label="Daily Discharges" 
        value={data.dailyDischarges} 
        delta={data.dailyDischargesDelta} 
        isPositiveGood={true}
      />
    </div>
  );
};
