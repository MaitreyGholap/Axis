import { generateId, randomFromArray, randomBetween, generateTimestamp, generateVitals } from './generators';

const firstNames = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan', 'Shaurya', 'Atharv', 'Advik', 'Pranav', 'Kabir', 'Rishi', 'Ananya', 'Diya', 'Avni', 'Saanvi', 'Kiara', 'Isha', 'Aadhya', 'Pari', 'Riya', 'Aarohi', 'Sara', 'Kavya'];
const lastNames = ['Kumar', 'Singh', 'Sharma', 'Patel', 'Yadav', 'Gupta', 'Thakur', 'Chauhan', 'Rajput', 'Jain', 'Verma', 'Mishra', 'Pandey', 'Das', 'Bose'];
const conditions = ['Fever', 'Chest Pain', 'Fracture', 'Migraine', 'Abdominal Pain', 'Asthma Attack', 'Hypertension', 'Diabetes Complication', 'Minor Burns', 'Infection'];
const departments = ['DEPT-001', 'DEPT-002', 'DEPT-003', 'DEPT-004', 'DEPT-005', 'DEPT-006', 'DEPT-007', 'DEPT-008'];

export const mockPatients = Array.from({ length: 65 }).map((_, i) => {
  const isWaiting = i < 15;
  const isCritical = !isWaiting && i % 8 === 0;
  
  let status = 'Admitted';
  if (isWaiting) status = 'Waiting';
  else if (isCritical) status = 'Critical';
  else if (i % 10 === 0) status = 'Discharged';

  const priority = isCritical ? 'High' : (isWaiting && i < 5 ? 'High' : (isWaiting ? 'Medium' : 'Low'));

  return {
    id: generateId('PX'),
    name: `${randomFromArray(firstNames)} ${randomFromArray(lastNames)}`,
    age: randomBetween(5, 85),
    gender: randomFromArray(['Male', 'Female']),
    departmentId: randomFromArray(departments),
    condition: randomFromArray(conditions),
    status,
    priority,
    admissionDate: isWaiting ? null : generateTimestamp(randomBetween(0, 5), randomBetween(0, 12)),
    doctorId: isWaiting ? null : `DOC-${randomBetween(1, 24).toString().padStart(3, '0')}`,
    bedId: (status === 'Admitted' || status === 'Critical') ? `BED-${randomBetween(100, 299)}` : null,
    waitTime: isWaiting ? randomBetween(5, 120) : 0, // minutes
    vitals: (status === 'Admitted' || status === 'Critical') ? generateVitals() : null,
    contact: `+91 98${randomBetween(10000000, 99999999)}`
  };
});
