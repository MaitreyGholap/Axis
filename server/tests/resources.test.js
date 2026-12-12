import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { db } from '../src/db.js';
import { createApp } from '../src/app.js';
import { seedDb, loginAs } from './helpers.js';

const app = createApp();
let admin, doctor, reception;
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const get = async (path, token = doctor) => (await request(app).get(path).set(auth(token))).body;

// IST calendar date (YYYY-MM-DD) for a timestamp
const istDate = (ms) => new Date(ms + 330 * 60_000).toISOString().slice(0, 10);
// a timestamp at hh:mm IST on the IST day `days` from today
const istAt = (days, hh, mm = 0) => {
  const today = istDate(Date.now());
  return new Date(`${today}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+05:30`).getTime() + days * 86400_000;
};

afterAll(() => db.end());

describe('departments, doctors and beds', () => {
  beforeAll(async () => {
    await seedDb();
    [admin, doctor, reception] = await Promise.all(['Admin', 'Doctor', 'Receptionist'].map((r) => loginAs(app, r)));
  }, 60000);

  it('department capacity is its bed count; ICU has 40', async () => {
    const depts = await get('/api/departments');
    expect(depts).toHaveLength(8);
    const icu = depts.find((d) => d.name === 'ICU');
    expect(icu).toMatchObject({ id: 'DEPT-002', kind: 'inpatient', capacity: 40 });
    const occupiedIcu = Number((await db.query(
      `SELECT count(*) AS n FROM beds WHERE ward_id = 'WARD-ICU' AND status = 'Occupied'`)).rows[0].n);
    expect(icu.currentLoad).toBe(occupiedIcu);
    expect(depts.find((d) => d.name === 'General Medicine').capacity).toBe(60);
  });

  it("OPD capacity is its daily slots and its load is today's non-cancelled appointments", async () => {
    const before = (await get('/api/departments')).find((d) => d.name === 'OPD');
    expect(before).toMatchObject({ kind: 'outpatient', capacity: 100 });
    const { rows } = await db.query(`SELECT id FROM patients LIMIT 1`);
    const pid = rows[0].id;
    await db.query(
      `INSERT INTO appointments (patient_id, doctor_id, starts_at, status) VALUES
       ($1, 'DOC-008', $2, 'Scheduled'), ($1, 'DOC-016', $3, 'Scheduled'), ($1, 'DOC-024', $2, 'Cancelled')`,
      [pid, new Date(istAt(0, 20, 45)).toISOString(), new Date(istAt(1, 20, 45)).toISOString()]
    );
    const after = (await get('/api/departments')).find((d) => d.name === 'OPD');
    expect(after.currentLoad).toBe(before.currentLoad + 1);
  });

  it('doctor patientLoad counts their admitted and critical patients', async () => {
    const doctors = await get('/api/doctors');
    expect(doctors).toHaveLength(24);
    const d = doctors[0];
    expect(d).toEqual(expect.objectContaining({
      id: expect.stringMatching(/^DOC-/), specialization: expect.any(String), status: expect.any(String),
      shift: { start: expect.stringMatching(/^\d\d:\d\d$/), end: expect.stringMatching(/^\d\d:\d\d$/) },
    }));
    const expected = Number((await db.query(
      `SELECT count(*) AS n FROM patients WHERE doctor_id = $1 AND status IN ('Admitted', 'Critical')`, [d.id])).rows[0].n);
    expect(d.patientLoad).toBe(expected);
    expect((await get('/api/doctors?departmentId=DEPT-002')).every((x) => x.departmentId === 'DEPT-002')).toBe(true);
  });

  it('beds come with ward name and patient name', async () => {
    const beds = await get('/api/beds');
    expect(beds).toHaveLength(200);
    const occupied = beds.find((b) => b.status === 'Occupied');
    expect(occupied).toEqual(expect.objectContaining({
      ward: expect.any(String), wardId: expect.any(String), departmentId: expect.any(String),
      patientId: expect.stringMatching(/^PX-/), patientName: expect.any(String),
    }));
    expect(beds.find((b) => b.id === 'BED-100').ward).toBe('Intensive Care Unit');
    expect((await get('/api/beds?type=ICU')).length).toBe(40);
  });

  it('bed summary adds up', async () => {
    const s = await get('/api/beds/summary');
    expect(s.occupied + s.available + s.maintenance).toBe(s.total);
    expect(s.utilizationRate).toBe(Math.round((s.occupied / s.total) * 100));
  });
});

describe('appointments', () => {
  let patientId;
  beforeAll(async () => {
    patientId = (await db.query(`SELECT id FROM patients LIMIT 1`)).rows[0].id;
  });

  const book = (body, token = reception) => request(app).post('/api/appointments').set(auth(token)).send(body);

  it('lists appointments for an IST date in the UI shape', async () => {
    const list = await get(`/api/appointments?date=${istDate(Date.now())}`);
    for (const a of list) {
      expect(a).toEqual(expect.objectContaining({
        id: expect.stringMatching(/^APT-/), patientName: expect.any(String), doctorName: expect.any(String),
        departmentId: expect.any(String), date: expect.any(String), duration: expect.any(Number),
      }));
      expect(istDate(new Date(a.date).getTime())).toBe(istDate(Date.now()));
    }
  });

  it('books an appointment', async () => {
    const res = await book({ patientId, doctorId: 'DOC-003', date: new Date(istAt(30, 10)).toISOString(), duration: 30 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ doctorId: 'DOC-003', status: 'Scheduled', duration: 30 });
  });

  it('an overlapping appointment for the same doctor is 409 DOCTOR_BUSY', async () => {
    const res = await book({ patientId, doctorId: 'DOC-003', date: new Date(istAt(30, 10, 15)).toISOString() });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('DOCTOR_BUSY');
  });

  it('back-to-back appointments are allowed', async () => {
    const res = await book({ patientId, doctorId: 'DOC-003', date: new Date(istAt(30, 10, 30)).toISOString() });
    expect(res.status).toBe(201);
  });

  it('a cancelled appointment frees the slot', async () => {
    const first = await book({ patientId, doctorId: 'DOC-005', date: new Date(istAt(31, 11)).toISOString() });
    const cancel = await request(app).patch(`/api/appointments/${first.body.id}`).set(auth(reception)).send({ status: 'Cancelled' });
    expect(cancel.body.status).toBe('Cancelled');
    const again = await book({ patientId, doctorId: 'DOC-005', date: new Date(istAt(31, 11)).toISOString() });
    expect(again.status).toBe(201);
  });

  it('moving an appointment onto a busy slot is 409', async () => {
    const a = await book({ patientId, doctorId: 'DOC-006', date: new Date(istAt(32, 9)).toISOString() });
    const b = await book({ patientId, doctorId: 'DOC-006', date: new Date(istAt(32, 12)).toISOString() });
    const res = await request(app).patch(`/api/appointments/${b.body.id}`).set(auth(reception))
      .send({ date: new Date(istAt(32, 9)).toISOString() });
    expect(res.status).toBe(409);
    expect(a.status).toBe(201);
  });

  it('a doctor cannot book appointments', async () => {
    const res = await book({ patientId, doctorId: 'DOC-007', date: new Date(istAt(33, 9)).toISOString() }, doctor);
    expect(res.status).toBe(403);
  });
});

describe('alerts', () => {
  it('lists open alerts and hides dismissed ones; only admins dismiss', async () => {
    await db.query(`INSERT INTO alerts (condition_key, severity, message, department_id)
                    VALUES ('ward_full:WARD-ICU', 'Critical', 'ICU is full', 'DEPT-002')`);
    const open = await get('/api/alerts');
    const alert = open.find((a) => a.message === 'ICU is full');
    expect(alert).toMatchObject({ severity: 'Critical', departmentId: 'DEPT-002', timestamp: expect.any(String) });

    expect((await request(app).post(`/api/alerts/${alert.id}/dismiss`).set(auth(doctor))).status).toBe(403);
    expect((await request(app).post(`/api/alerts/${alert.id}/dismiss`).set(auth(admin))).status).toBe(200);
    expect((await get('/api/alerts')).find((a) => a.id === alert.id)).toBeUndefined();
  });

  it('recommendations are empty before analytics have run', async () => {
    expect(await get('/api/alerts/recommendations')).toEqual([]);
  });

  it('recommendations come from the analytics results', async () => {
    const recs = [{ id: 'icu-low', title: 'Keep ICU beds clear', description: 'Only 2 ICU beds free', action: 'Review ICU patients' }];
    await db.query(`INSERT INTO analytics_results (key, data) VALUES ('recommendations', $1)`, [JSON.stringify(recs)]);
    expect(await get('/api/alerts/recommendations')).toEqual(recs);
  });
});
