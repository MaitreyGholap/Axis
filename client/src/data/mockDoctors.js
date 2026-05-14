import { randomBetween } from './generators';

const specializations = ['Emergency Medicine', 'Critical Care', 'Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'Internal Medicine', 'General Practice'];

export const mockDoctors = Array.from({ length: 24 }).map((_, i) => {
  const deptIndex = i % 8;
  const statuses = ['Available', 'In-Surgery', 'On-Break', 'Off-Duty'];
  
  // Weights for status: 60% Available, 20% In-Surgery, 10% On-Break, 10% Off-Duty
  const statusRoll = Math.random();
  let status = 'Available';
  if (statusRoll > 0.9) status = 'Off-Duty';
  else if (statusRoll > 0.8) status = 'On-Break';
  else if (statusRoll > 0.6) status = 'In-Surgery';

  const firstNames = ['Amit', 'Priya', 'Rahul', 'Sneha', 'Vikram', 'Neha', 'Sanjay', 'Kavita', 'Arun', 'Pooja', 'Rohan', 'Meera'];
  const lastNames = ['Sharma', 'Patel', 'Singh', 'Gupta', 'Kumar', 'Reddy', 'Joshi', 'Verma', 'Desai', 'Iyer', 'Mehta', 'Nair'];

  return {
    id: `DOC-${(i + 1).toString().padStart(3, '0')}`,
    name: `Dr. ${firstNames[i % firstNames.length]} ${lastNames[(i * 3) % lastNames.length]}`,
    departmentId: `DEPT-00${deptIndex + 1}`,
    specialization: specializations[deptIndex],
    status,
    patientLoad: status === 'Off-Duty' ? 0 : randomBetween(2, 15),
    shift: {
      start: '08:00',
      end: '16:00'
    }
  };
});
