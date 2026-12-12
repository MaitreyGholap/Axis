import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { db } from '../src/db.js';
import { createApp } from '../src/app.js';
import { seedDb, loginAs } from './helpers.js';

const app = createApp();
let admin, doctor, reception;
const auth = (t) => ({ Authorization: `Bearer ${t}` });

async function freeBed() {
  const { rows } = await db.query(`SELECT id FROM beds WHERE status = 'Available' ORDER BY id LIMIT 1`);
  return rows[0].id;
}

async function newWaitingPatient(name = 'Test Patient') {
  const res = await request(app).post('/api/patients').set(auth(reception)).send({
    name, age: 42, gender: 'Female', contact: '+91 9800000000', departmentId: 'DEPT-007',
    condition: 'Fever', priority: 'Medium',
  });
  expect(res.status).toBe(201);
  return res.body;
}

describe('patients', () => {
  beforeAll(async () => {
    await seedDb();
    [admin, doctor, reception] = await Promise.all(['Admin', 'Doctor', 'Receptionist'].map((r) => loginAs(app, r)));
  }, 60000);
  afterAll(() => db.end());

  it('requires login', async () => {
    expect((await request(app).get('/api/patients')).status).toBe(401);
  });

  it('lists patients in the shape the UI uses', async () => {
    const res = await request(app).get('/api/patients?status=Admitted').set(auth(doctor));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toEqual(expect.objectContaining({
      id: expect.stringMatching(/^PX-/), name: expect.any(String), departmentId: expect.any(String),
      status: 'Admitted', bedId: expect.stringMatching(/^BED-/), admissionDate: expect.any(String),
      waitTime: expect.any(Number),
    }));
  });

  it('search matches part of a name, case-insensitively', async () => {
    const { rows } = await db.query(`SELECT name FROM patients LIMIT 1`);
    const part = rows[0].name.split(' ')[0].slice(0, 3).toLowerCase();
    const res = await request(app).get(`/api/patients?search=${part}`).set(auth(doctor));
    expect(res.body.length).toBeGreaterThan(0);
    for (const p of res.body) expect(p.name.toLowerCase().includes(part) || p.id.toLowerCase().includes(part)).toBe(true);
  });

  it('queue is Waiting patients by priority, then longest wait', async () => {
    const res = await request(app).get('/api/patients/queue').set(auth(reception));
    const order = { High: 3, Medium: 2, Low: 1 };
    expect(res.body.length).toBeGreaterThan(0);
    for (let i = 1; i < res.body.length; i++) {
      const [a, b] = [res.body[i - 1], res.body[i]];
      expect(a.status).toBe('Waiting');
      expect(order[a.priority] > order[b.priority] || (a.priority === b.priority && a.waitTime >= b.waitTime)).toBe(true);
    }
  });

  it('receptionist registers a waiting patient and it is logged', async () => {
    const before = Number((await db.query('SELECT count(*) AS n FROM activity_log')).rows[0].n);
    const p = await newWaitingPatient('Registered Person');
    expect(p).toMatchObject({ id: expect.stringMatching(/^PX-\d{5}$/), status: 'Waiting', bedId: null });
    const after = Number((await db.query('SELECT count(*) AS n FROM activity_log')).rows[0].n);
    expect(after).toBe(before + 1);
  });

  it('a doctor cannot register patients', async () => {
    const res = await request(app).post('/api/patients').set(auth(doctor)).send({
      name: 'X', age: 1, gender: 'Male', departmentId: 'DEPT-007', condition: 'Fever', priority: 'Low',
    });
    expect(res.status).toBe(403);
  });

  it('an invalid body is 400 VALIDATION', async () => {
    const res = await request(app).post('/api/patients').set(auth(reception)).send({ name: '' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION');
  });

  it('admitting puts the patient in the bed', async () => {
    const p = await newWaitingPatient('Admit Me');
    const bedId = await freeBed();
    const res = await request(app).post(`/api/patients/${p.id}/admit`).set(auth(reception)).send({ bedId });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: p.id, status: 'Admitted', bedId });
    const bed = (await db.query('SELECT * FROM beds WHERE id = $1', [bedId])).rows[0];
    expect(bed.patient_id).toBe(p.id);
  });

  it('a second patient on the same bed gets 409 BED_TAKEN', async () => {
    const first = await newWaitingPatient('First');
    const second = await newWaitingPatient('Second');
    const bedId = await freeBed();
    const [a, b] = await Promise.all([
      request(app).post(`/api/patients/${first.id}/admit`).set(auth(reception)).send({ bedId }),
      request(app).post(`/api/patients/${second.id}/admit`).set(auth(reception)).send({ bedId }),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect([a, b].find((r) => r.status === 409).body.error).toBe('BED_TAKEN');
  });

  it('a doctor transfers then discharges, freeing the bed and logging it', async () => {
    const p = await newWaitingPatient('Move Me');
    const bed1 = await freeBed();
    await request(app).post(`/api/patients/${p.id}/admit`).set(auth(reception)).send({ bedId: bed1 });
    const bed2 = await freeBed();
    const moved = await request(app).post(`/api/patients/${p.id}/transfer`).set(auth(doctor)).send({ bedId: bed2 });
    expect(moved.status).toBe(200);
    expect(moved.body.bedId).toBe(bed2);

    const out = await request(app).post(`/api/patients/${p.id}/discharge`).set(auth(doctor));
    expect(out.status).toBe(200);
    expect(out.body).toMatchObject({ status: 'Discharged', bedId: null, dischargeDate: expect.any(String) });
    expect((await db.query('SELECT status FROM beds WHERE id = $1', [bed2])).rows[0].status).toBe('Available');
    const { rows } = await db.query(`SELECT type FROM activity_log ORDER BY id DESC LIMIT 1`);
    expect(rows[0].type).toBe('Discharge');
  });

  it('a receptionist cannot discharge', async () => {
    const { rows } = await db.query(`SELECT id FROM patients WHERE status = 'Admitted' LIMIT 1`);
    expect((await request(app).post(`/api/patients/${rows[0].id}/discharge`).set(auth(reception))).status).toBe(403);
  });

  it('a doctor updates priority, status and vitals', async () => {
    const { rows } = await db.query(`SELECT id FROM patients WHERE status = 'Admitted' LIMIT 1`);
    const res = await request(app).patch(`/api/patients/${rows[0].id}`).set(auth(doctor)).send({
      status: 'Critical', priority: 'High', vitals: { bp: '90/60', heartRate: 120, temp: '101.2', spO2: 89 },
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'Critical', priority: 'High', vitals: { spO2: 89 } });
  });

  it('PATCH cannot discharge (that goes through /discharge)', async () => {
    const { rows } = await db.query(`SELECT id FROM patients WHERE status = 'Admitted' LIMIT 1`);
    const res = await request(app).patch(`/api/patients/${rows[0].id}`).set(auth(admin)).send({ status: 'Discharged' });
    expect(res.status).toBe(400);
  });

  it('unknown patient is 404', async () => {
    expect((await request(app).get('/api/patients/PX-99999').set(auth(admin))).status).toBe(404);
  });
});
