// Rates taken from the Kaggle "ER Wait Time" dataset (5,000 simulated visits, 2024), profiled in
// pandas. The seed (and the Python simulator) use these so live numbers match the ER baseline.

// 5,000 visits over 365 days across the pooled dataset. No scaling factor: this is Axis's ER volume.
export const ER_VISITS_PER_DAY = 13.7;

// Share of visits by urgency (Critical 1242, High 1245, Medium 1291, Low 1222).
export const URGENCY_MIX = { Critical: 0.25, High: 0.25, Medium: 0.26, Low: 0.24 };

// Share of visits admitted, by urgency (overall about 37%).
export const ADMIT_RATE_BY_URGENCY = { Critical: 0.5, High: 0.51, Medium: 0.39, Low: 0.09 };

// Share who left without being seen, by urgency.
export const LWBS_RATE_BY_URGENCY = { Critical: 0, High: 0, Medium: 0.04, Low: 0.16 };

// Mean total wait in minutes, by urgency.
export const MEAN_WAIT_BY_URGENCY = { Critical: 18.4, High: 43.2, Medium: 93.7, Low: 173.5 };

// Urgency -> Axis patient priority.
export const URGENCY_TO_PRIORITY = { Critical: 'High', High: 'High', Medium: 'Medium', Low: 'Low' };

// --- Axis's own settings (not from the dataset) ---

// The ER only explains ~5 admissions a day. Most inpatients in a real hospital arrive as planned
// admissions (OPD referrals, electives, post-surgery ICU). This rate keeps occupancy near a typical
// 70-75%. Rule of thumb: beds in use = admissions per day × average stay in days.
export const PLANNED_ADMISSIONS_PER_DAY = 25;

// Average length of stay in days, by department.
export const MEAN_LOS_DAYS = {
  'DEPT-001': 2,   // Emergency (observation ward, ER patients only)
  'DEPT-002': 5,   // ICU
  'DEPT-003': 5,   // Cardiology
  'DEPT-004': 6,   // Neurology
  'DEPT-005': 5,   // Orthopedics
  'DEPT-006': 3,   // Pediatrics
  'DEPT-007': 4.5, // General Medicine
};

// Which department an ER patient is sent to.
export const ER_DEPARTMENT_WEIGHTS = {
  'DEPT-001': 40, 'DEPT-003': 12, 'DEPT-004': 8, 'DEPT-005': 12, 'DEPT-006': 8, 'DEPT-007': 20,
};

// Planned admissions per day by department, sized so each department lands near 75% full:
// beds × 0.75 ÷ average stay (e.g. ICU 40 × 0.75 ÷ 5 = 6/day), minus what the ER already sends.
export const PLANNED_DEPARTMENT_WEIGHTS = {
  'DEPT-002': 5.5, 'DEPT-003': 2.5, 'DEPT-004': 2, 'DEPT-005': 2.5, 'DEPT-006': 4.5, 'DEPT-007': 8,
};
