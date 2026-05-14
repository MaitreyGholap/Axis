import { randomFromArray } from './generators';

export const mockBeds = Array.from({ length: 200 }).map((_, i) => {
  const isICU = i < 40;
  const wardName = isICU ? 'Intensive Care Unit' : `Ward ${String.fromCharCode(65 + Math.floor((i - 40) / 20))}`;
  const bedType = isICU ? 'ICU' : (i % 5 === 0 ? 'Private' : 'General');
  
  // Realistic status distribution: 70% Occupied, 25% Available, 5% Maintenance
  const statusRoll = Math.random();
  let status = 'Occupied';
  if (statusRoll > 0.95) status = 'Maintenance';
  else if (statusRoll > 0.70) status = 'Available';

  return {
    id: `BED-${100 + i}`,
    ward: wardName,
    type: bedType,
    status,
    // We don't hardcode patient ID here to avoid sync issues with mockPatients,
    // the resourceService will map them dynamically
  };
});
