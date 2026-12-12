// Builds a realistic, repeatable hospital: reference data plus 30 days of patient history that ends
// at `now`. Patients are replayed in arrival order against the beds, so a bed is only ever given to
// one patient at a time and the final state (occupied beds, waiting queue) is consistent.
import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeRng } from './rng.js';
import {
  ER_VISITS_PER_DAY, URGENCY_MIX, ADMIT_RATE_BY_URGENCY, LWBS_RATE_BY_URGENCY, MEAN_WAIT_BY_URGENCY,
  URGENCY_TO_PRIORITY, PLANNED_ADMISSIONS_PER_DAY, MEAN_LOS_DAYS, ER_DEPARTMENT_WEIGHTS,
  PLANNED_DEPARTMENT_WEIGHTS,
} from './baseline.js';
import { FIRST_NAMES, LAST_NAMES, CONDITIONS, DOCTOR_FIRST, DOCTOR_LAST } from './names.js';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const IST_OFFSET = 330 * MIN;
const HISTORY_DAYS = 30;
const MAX_WAIT_MIN = 240; // nobody waits more than 4 hours in the queue

export const DEPARTMENTS = [
  { id: 'DEPT-001', name: 'Emergency', color: 'rose', kind: 'inpatient' },
  { id: 'DEPT-002', name: 'ICU', color: 'rose', kind: 'inpatient' },
  { id: 'DEPT-003', name: 'Cardiology', color: 'amber', kind: 'inpatient' },
  { id: 'DEPT-004', name: 'Neurology', color: 'emerald', kind: 'inpatient' },
  { id: 'DEPT-005', name: 'Orthopedics', color: 'amber', kind: 'inpatient' },
  { id: 'DEPT-006', name: 'Pediatrics', color: 'emerald', kind: 'inpatient' },
  { id: 'DEPT-007', name: 'General Medicine', color: 'amber', kind: 'inpatient' },
  { id: 'DEPT-008', name: 'OPD', color: 'amber', kind: 'outpatient', daily_slots: 100 },
];

export const WARDS = [
  { id: 'WARD-ICU', name: 'Intensive Care Unit', department_id: 'DEPT-002' },
  { id: 'WARD-A', name: 'Ward A', department_id: 'DEPT-001' },
  { id: 'WARD-B', name: 'Ward B', department_id: 'DEPT-003' },
  { id: 'WARD-C', name: 'Ward C', department_id: 'DEPT-004' },
  { id: 'WARD-D', name: 'Ward D', department_id: 'DEPT-005' },
  { id: 'WARD-E', name: 'Ward E', department_id: 'DEPT-006' },
  { id: 'WARD-F', name: 'Ward F', department_id: 'DEPT-007' },
  { id: 'WARD-G', name: 'Ward G', department_id: 'DEPT-007' },
  { id: 'WARD-H', name: 'Ward H', department_id: 'DEPT-007' },
];

const SPECIALIZATIONS = ['Emergency Medicine', 'Critical Care', 'Cardiology', 'Neurology', 'Orthopedics',
  'Pediatrics', 'Internal Medicine', 'General Practice'];
const SHIFTS = [['08:00', '16:00'], ['16:00', '00:00'], ['00:00', '08:00']];

const iso = (ms) => new Date(ms).toISOString();
const istMidnight = (ms) => Math.floor((ms + IST_OFFSET) / DAY) * DAY - IST_OFFSET;

function buildBeds(rng) {
  const beds = [];
  for (let i = 0; i < 40; i++) beds.push({ id: `BED-${100 + i}`, ward_id: 'WARD-ICU', type: 'ICU' });
  WARDS.slice(1).forEach((ward, w) => {
    for (let i = 0; i < 20; i++) {
      beds.push({ id: `BED-${140 + w * 20 + i}`, ward_id: ward.id, type: i % 5 === 0 ? 'Private' : 'General' });
    }
  });
  // about 5% of beds are out of service
  return beds.map((b) => ({ ...b, maintenance: rng.next() < 0.05, freeAt: 0, patient: null }));
}

function buildDoctors(rng) {
  return Array.from({ length: 24 }, (_, i) => {
    const r = rng.next();
    const status = r > 0.9 ? 'Off-Duty' : r > 0.8 ? 'On-Break' : r > 0.6 ? 'In-Surgery' : 'Available';
    const [start, end] = SHIFTS[Math.floor(i / 8)];
    return {
      id: `DOC-${String(i + 1).padStart(3, '0')}`,
      name: `Dr. ${DOCTOR_FIRST[i % DOCTOR_FIRST.length]} ${DOCTOR_LAST[(i * 3) % DOCTOR_LAST.length]}`,
      department_id: `DEPT-00${(i % 8) + 1}`,
      specialization: SPECIALIZATIONS[i % 8],
      status,
      shift_start: start,
      shift_end: end,
    };
  });
}

function vitals(rng, critical) {
  return {
    bp: `${rng.int(critical ? 85 : 110, critical ? 170 : 140)}/${rng.int(60, 95)}`,
    heartRate: rng.int(critical ? 50 : 60, critical ? 130 : 100),
    temp: (rng.int(970, critical ? 1030 : 995) / 10).toFixed(1),
    spO2: rng.int(critical ? 85 : 95, 100),
  };
}

// Replays 30 days of arrivals against the beds and returns patients, final bed state and events.
function simulateHistory(rng, now, beds, doctors) {
  const start = now - HISTORY_DAYS * DAY;
  const arrivals = [];
  for (let d = 0; d < HISTORY_DAYS; d++) {
    for (let i = rng.poisson(ER_VISITS_PER_DAY); i > 0; i--) {
      arrivals.push({ source: 'ER', at: start + d * DAY + rng.next() * DAY });
    }
    for (let i = rng.poisson(PLANNED_ADMISSIONS_PER_DAY); i > 0; i--) {
      arrivals.push({ source: 'Planned', at: start + d * DAY + rng.next() * DAY });
    }
  }
  arrivals.sort((a, b) => a.at - b.at);

  const wardOf = Object.fromEntries(WARDS.map((w) => [w.id, w]));
  const doctorsIn = (dept) => doctors.filter((d) => d.department_id === dept);
  const findBed = (dept, at) => {
    const candidates = beds.filter(
      (b) => !b.maintenance && b.freeAt <= at && wardOf[b.ward_id].department_id === dept
    );
    return candidates.length ? rng.pick(candidates) : null;
  };

  const patients = [];
  const events = [];
  let n = 0;

  for (const arrival of arrivals) {
    const urgency = arrival.source === 'ER' ? rng.weighted(URGENCY_MIX) : rng.pick(['Medium', 'Low']);
    const p = {
      id: `PX-${String(++n).padStart(5, '0')}`,
      name: `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`,
      age: rng.int(1, 85),
      gender: rng.pick(['Male', 'Female']),
      contact: `+91 98${rng.int(10000000, 99999999)}`,
      condition: rng.pick(CONDITIONS),
      priority: URGENCY_TO_PRIORITY[urgency],
      admission_source: arrival.source,
      urgency: arrival.source === 'ER' ? urgency : null,
      arrived_at: arrival.at,
      seen_at: null,
      admitted_at: null,
      discharged_at: null,
      left_without_being_seen: false,
      doctor_id: null,
      vitals: null,
    };

    let admit;
    if (arrival.source === 'ER') {
      const waitMin = Math.min(rng.exponential(MEAN_WAIT_BY_URGENCY[urgency]), MAX_WAIT_MIN);
      const seenAt = arrival.at + waitMin * MIN;
      const leaves = rng.next() < LWBS_RATE_BY_URGENCY[urgency];
      admit = !leaves && rng.next() < ADMIT_RATE_BY_URGENCY[urgency];
      p.department_id = urgency === 'Critical' && admit && rng.next() < 0.5
        ? 'DEPT-002'
        : rng.weighted(ER_DEPARTMENT_WEIGHTS);
      if (seenAt > now) {
        p.status = 'Waiting';
        patients.push(p);
        events.push({ at: p.arrived_at, type: 'Registration', message: `${p.name} registered at the ER (${urgency} urgency)` });
        continue;
      }
      p.seen_at = seenAt;
      p.left_without_being_seen = leaves;
      if (!admit) {
        p.status = 'Discharged';
        p.discharged_at = seenAt;
        patients.push(p);
        continue;
      }
    } else {
      admit = true;
      p.department_id = rng.weighted(PLANNED_DEPARTMENT_WEIGHTS);
      p.seen_at = arrival.at;
    }

    const bed = findBed(p.department_id, p.seen_at);
    if (!bed) {
      if (arrival.source === 'Planned') continue; // no bed: the planned admission is postponed
      p.status = 'Discharged'; // ER patient stabilised and transferred out
      p.discharged_at = p.seen_at;
      patients.push(p);
      continue;
    }

    p.admitted_at = p.seen_at;
    p.doctor_id = rng.pick(doctorsIn(p.department_id)).id;
    const losMs = MEAN_LOS_DAYS[p.department_id] * (0.5 + rng.next()) * DAY;
    const leavesAt = p.admitted_at + losMs;
    events.push({ at: p.admitted_at, type: 'Admission', message: `${p.name} admitted to ${wardOf[bed.ward_id].name} (${bed.id})` });

    if (leavesAt <= now) {
      p.status = 'Discharged';
      p.discharged_at = leavesAt;
      bed.freeAt = leavesAt;
      events.push({ at: leavesAt, type: 'Discharge', message: `${p.name} discharged from ${wardOf[bed.ward_id].name}` });
    } else {
      const critical = p.department_id === 'DEPT-002' || (urgency === 'Critical' && rng.next() < 0.4);
      p.status = critical ? 'Critical' : 'Admitted';
      p.vitals = vitals(rng, critical);
      bed.freeAt = Infinity;
      bed.patient = p.id;
    }
    patients.push(p);
  }
  return { patients, events };
}

function buildAppointments(rng, now, doctors, patients) {
  const appointments = [];
  const taken = new Set();
  const today = istMidnight(now);
  let n = 0;
  for (let d = -7; d <= 7; d++) {
    const perDay = rng.int(8, 14);
    for (let i = 0; i < perDay; i++) {
      const doctor = rng.pick(doctors);
      const slot = rng.int(0, 15); // 09:00 to 16:30 IST, 30-minute slots
      const key = `${doctor.id}:${d}:${slot}`;
      if (taken.has(key)) continue;
      taken.add(key);
      const startsAt = today + d * DAY + 9 * HOUR + slot * 30 * MIN;
      let status = 'Scheduled';
      if (startsAt + 30 * MIN <= now) status = rng.next() < 0.9 ? 'Completed' : 'Cancelled';
      else if (startsAt <= now) status = 'In-Progress';
      appointments.push({
        id: `APT-${String(++n).padStart(5, '0')}`,
        patient_id: rng.pick(patients).id,
        doctor_id: doctor.id,
        starts_at: iso(startsAt),
        duration_min: 30,
        status,
        notes: '',
      });
    }
  }
  return appointments;
}

async function insertRows(client, table, rows) {
  if (!rows.length) return;
  await client.query(
    `INSERT INTO ${table} SELECT * FROM json_populate_recordset(null::${table}, $1::json)`,
    [JSON.stringify(rows)]
  );
}

export async function seed(pool, { now = new Date(), seed: seedValue = 42 } = {}) {
  const nowMs = now.getTime();
  const rng = makeRng(seedValue);
  const beds = buildBeds(rng);
  const doctors = buildDoctors(rng);
  const { patients, events } = simulateHistory(rng, nowMs, beds, doctors);
  const appointments = buildAppointments(rng, nowMs, doctors, patients);
  const passwordHash = await bcrypt.hash('password123', 10);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: tables } = await client.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'
       AND tablename NOT IN ('schema_migrations', 'er_visits')`
    );
    await client.query(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`);

    await insertRows(client, 'users', [
      { id: 'USR-001', name: 'Admin User', email: 'admin@axis.health', password_hash: passwordHash, role: 'Admin', avatar: 'A' },
      { id: 'USR-002', name: 'Dr. Sharma', email: 'doctor@axis.health', password_hash: passwordHash, role: 'Doctor', avatar: 'S' },
      { id: 'USR-003', name: 'Front Desk', email: 'reception@axis.health', password_hash: passwordHash, role: 'Receptionist', avatar: 'F' },
    ]);
    await insertRows(client, 'departments', DEPARTMENTS.map((d) => ({ daily_slots: null, ...d })));
    await insertRows(client, 'wards', WARDS);
    await insertRows(client, 'doctors', doctors);
    await insertRows(client, 'patients', patients.map((p) => ({
      ...p,
      arrived_at: iso(p.arrived_at),
      seen_at: p.seen_at && iso(p.seen_at),
      admitted_at: p.admitted_at && iso(p.admitted_at),
      discharged_at: p.discharged_at && iso(p.discharged_at),
    })));
    await insertRows(client, 'beds', beds.map((b) => ({
      id: b.id,
      ward_id: b.ward_id,
      type: b.type,
      status: b.maintenance ? 'Maintenance' : b.patient ? 'Occupied' : 'Available',
      patient_id: b.patient,
    })));
    await insertRows(client, 'appointments', appointments);
    await insertRows(client, 'activity_log', events
      .filter((e) => e.at <= nowMs)
      .sort((a, b) => a.at - b.at)
      .slice(-60)
      .map((e, i) => ({ id: i + 1, type: e.type, message: e.message, source: 'user', created_at: iso(e.at) })));

    // Continue numbering after the highest id stored (ids can have gaps: postponed admissions).
    await client.query(`SELECT setval('patient_seq', (SELECT max(substring(id FROM 4)::int) FROM patients))`);
    await client.query(`SELECT setval('appointment_seq', (SELECT max(substring(id FROM 5)::int) FROM appointments))`);
    await client.query(`SELECT setval('activity_log_id_seq', (SELECT max(id) FROM activity_log))`);
    await client.query(`INSERT INTO simulator_state (id, last_simulated_at) VALUES (1, $1)`, [iso(nowMs)]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// `npm run seed`
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { db } = await import('../db.js');
  const { migrate } = await import('../migrate.js');
  await migrate(db.pool);
  await seed(db.pool, { now: new Date() });
  const { rows } = await db.query(`SELECT
    (SELECT count(*) FROM patients) AS patients,
    (SELECT count(*) FROM beds WHERE status = 'Occupied') AS occupied,
    (SELECT count(*) FROM patients WHERE status = 'Waiting') AS waiting`);
  console.log('Seeded:', rows[0]);
  await db.end();
}
