import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { db } from '../src/db.js';
import { createApp } from '../src/app.js';
import { resetDb, seedDb, loginAs } from './helpers.js';

const app = createApp();
let token;
const get = async (path) => (await request(app).get(path).set({ Authorization: `Bearer ${token}` })).body;

// A tiny hospital: 10 beds, 2 doctors (1 off duty), patients at known times relative to now.
async function buildKnownHospital() {
  await resetDb();
  await seedUsersOnly();
  await db.query(`INSERT INTO departments (id, name, color, kind) VALUES ('DEPT-007', 'General Medicine', 'amber', 'inpatient')`);
  await db.query(`INSERT INTO wards (id, name, department_id) VALUES ('WARD-F', 'Ward F', 'DEPT-007')`);
  await db.query(`INSERT INTO doctors (id, name, department_id, specialization, status, shift_start, shift_end) VALUES
    ('DOC-001', 'Dr. A', 'DEPT-007', 'Internal Medicine', 'Available', '08:00', '16:00'),
    ('DOC-002', 'Dr. B', 'DEPT-007', 'Internal Medicine', 'Off-Duty', '16:00', '00:00')`);
  await db.query(`INSERT INTO beds (id, ward_id, type, status)
                  SELECT 'BED-' || g, 'WARD-F', 'General', 'Available' FROM generate_series(1, 10) g`);

  // [id, arrived h ago, seen h ago, admitted h ago, discharged h ago, status]
  const rows = [
    // admitted in the last 24h, still in a bed (waits: 30 min, 60 min)
    ['PX-1', 10, 9.5, 9.5, null, 'Admitted'],
    ['PX-2', 5, 4, 4, null, 'Critical'],
    // admitted 24-48h ago, still in a bed (wait 2h, outside the 24h wait window)
    ['PX-3', 32, 30, 30, null, 'Admitted'],
    // admitted 24-48h ago, discharged in the last 24h
    ['PX-4', 40, 39, 39, 3, 'Discharged'],
    // admitted 3 days ago, discharged 24-48h ago
    ['PX-5', 73, 72, 72, 30, 'Discharged'],
    // ER visit treated and sent home in the last 24h (wait 90 min), never admitted
    ['PX-6', 6, 4.5, null, 4.5, 'Discharged'],
    // waiting right now (no seen_at)
    ['PX-7', 1, null, null, null, 'Waiting'],
  ];
  for (const [id, arrived, seen, admitted, discharged, status] of rows) {
    const at = (h) => (h === null ? null : new Date(Date.now() - h * 3600_000).toISOString());
    await db.query(
      `INSERT INTO patients (id, name, age, gender, department_id, doctor_id, condition, status, priority,
                             arrived_at, seen_at, admitted_at, discharged_at)
       VALUES ($1, $1, 40, 'Male', 'DEPT-007', $2, 'Fever', $3, 'Medium', $4, $5, $6, $7)`,
      [id, admitted !== null ? 'DOC-001' : null, status, at(arrived), at(seen), at(admitted), at(discharged)]
    );
  }
  await db.query(`UPDATE beds SET status = 'Occupied', patient_id = 'PX-1' WHERE id = 'BED-1'`);
  await db.query(`UPDATE beds SET status = 'Occupied', patient_id = 'PX-2' WHERE id = 'BED-2'`);
  await db.query(`UPDATE beds SET status = 'Occupied', patient_id = 'PX-3' WHERE id = 'BED-3'`);
  await db.query(`UPDATE beds SET status = 'Maintenance' WHERE id = 'BED-10'`);
}

async function seedUsersOnly() {
  const bcrypt = (await import('bcryptjs')).default;
  await db.query(`INSERT INTO users (id, name, email, password_hash, role, avatar)
                  VALUES ('USR-001', 'Admin User', 'admin@axis.health', $1, 'Admin', 'A')`,
  [await bcrypt.hash('password123', 4)]);
}

afterAll(() => db.end());

describe('dashboard metrics on a known hospital', () => {
  let d;
  beforeAll(async () => {
    await buildKnownHospital();
    token = await loginAs(app, 'Admin');
    d = await get('/api/dashboard');
  }, 60000);

  it('active patients: 3 in beds now, 2 a day ago (PX-3, PX-4) -> +50%', () => {
    expect(d.metrics.activePatients).toBe(3);
    expect(d.metrics.activePatientsDelta).toBe(50);
  });

  it('bed occupancy: 3 of 10 beds = 30%, 20% a day ago -> +50%', () => {
    expect(d.metrics.bedOccupancy).toBe(30);
    expect(d.metrics.bedOccupancyDelta).toBe(50);
  });

  it('daily admissions: 2 in the last 24h vs 2 the day before -> 0%', () => {
    expect(d.metrics.dailyAdmissions).toBe(2);
    expect(d.metrics.dailyAdmissionsDelta).toBe(0);
  });

  it('daily discharges count inpatients only: 1 vs 1', () => {
    expect(d.metrics.dailyDischarges).toBe(1);
    expect(d.metrics.dailyDischargesDelta).toBe(0);
  });

  it('avg wait = mean of waits for patients seen in the last 24h: (30 + 60 + 90) / 3 = 60 min', () => {
    expect(d.metrics.avgWaitTime).toBe(60);
  });

  it('avg wait delta compares with the day before: PX-3 (120 min) and PX-4 (60 min) -> 90 -> -33%', () => {
    expect(d.metrics.avgWaitTimeDelta).toBe(-33);
  });

  it('doctor utilisation: 3 patients / (1 on-duty doctor x 8) = 38%, no delta', () => {
    expect(d.metrics.doctorUtil).toBe(38);
    expect(d.metrics.doctorUtilDelta).toBeNull();
  });

  it('flow data covers the last 7 IST days ending today', () => {
    expect(d.flowData).toHaveLength(7);
    const total = d.flowData.reduce((s, x) => s + x.admissions, 0);
    expect(total).toBe(5);
    expect(d.flowData[6]).toEqual(expect.objectContaining({ date: expect.any(String), admissions: expect.any(Number), discharges: expect.any(Number) }));
  });

  it('includes departments, activity and analytics freshness', () => {
    expect(d.departmentData[0]).toMatchObject({ name: 'General Medicine', capacity: 10, currentLoad: 3 });
    expect(Array.isArray(d.activities)).toBe(true);
    expect(d.analyticsUpdatedAt).toBeNull();
  });
});

describe('deltas', () => {
  it('a delta is null when the previous window is empty', async () => {
    await db.query(`DELETE FROM beds WHERE patient_id IN ('PX-3')`);
    await db.query(`UPDATE patients SET admitted_at = now() - interval '1 hour' WHERE admitted_at < now() - interval '24 hours'`);
    const d = await get('/api/dashboard');
    expect(d.metrics.dailyAdmissionsDelta).toBeNull();
  });
});

describe('analytics endpoints', () => {
  beforeAll(async () => {
    await seedDb();
    token = await loginAs(app, 'Admin');
  }, 60000);

  it('status is null before the job has run, then shows the last successful run', async () => {
    expect(await get('/api/analytics/status')).toEqual({ updatedAt: null });
    await db.query(`INSERT INTO analytics_runs (status, ran_at) VALUES ('ok', now() - interval '2 hours'), ('error', now())`);
    const { updatedAt } = await get('/api/analytics/status');
    expect(Date.now() - new Date(updatedAt).getTime()).toBeGreaterThan(3600_000); // the error run doesn't count
    await db.query(`DELETE FROM analytics_runs`);
  });

  it('returns null data before the analytics job has ever run', async () => {
    expect(await get('/api/analytics/wait_distribution')).toEqual({ key: 'wait_distribution', data: null, computedAt: null });
  });

  it('returns stored results', async () => {
    await db.query(`INSERT INTO analytics_results (key, data) VALUES ('wait_heatmap', '[{"day":"Monday","band":"Evening","avgWait":120,"visits":40}]')`);
    const res = await get('/api/analytics/wait_heatmap');
    expect(res.data[0]).toMatchObject({ day: 'Monday', avgWait: 120 });
    expect(res.computedAt).toEqual(expect.any(String));
  });

  it('unknown keys are 404', async () => {
    const res = await request(app).get('/api/analytics/not_a_key').set({ Authorization: `Bearer ${token}` });
    expect(res.status).toBe(404);
  });

  it('trends returns one row per day', async () => {
    const t = await get('/api/analytics/trends?days=14');
    expect(t).toHaveLength(14);
    expect(t.reduce((s, x) => s + x.admissions, 0)).toBeGreaterThan(0);
  });

  it('dashboard shows when analytics last ran successfully', async () => {
    await db.query(`INSERT INTO analytics_runs (status) VALUES ('ok')`);
    expect((await get('/api/dashboard')).analyticsUpdatedAt).toEqual(expect.any(String));
  });
});
