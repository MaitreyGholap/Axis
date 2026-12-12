import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { db } from '../src/db.js';
import { seed } from '../src/seed/seed.js';

const NOW = new Date('2026-12-12T09:00:00Z');
const count = async (sql) => Number((await db.query(sql)).rows[0].n);

describe('seed', () => {
  beforeAll(async () => {
    await seed(db.pool, { now: NOW, seed: 42 });
  }, 60000);
  afterAll(() => db.end());

  it('creates the fixed reference data', async () => {
    expect(await count('SELECT count(*) AS n FROM departments')).toBe(8);
    expect(await count('SELECT count(*) AS n FROM wards')).toBe(9);
    expect(await count('SELECT count(*) AS n FROM beds')).toBe(200);
    expect(await count(`SELECT count(*) AS n FROM beds WHERE type = 'ICU'`)).toBe(40);
    expect(await count('SELECT count(*) AS n FROM doctors')).toBe(24);
    expect(await count('SELECT count(*) AS n FROM users')).toBe(3);
  });

  it('every occupied bed holds an Admitted or Critical patient, and every such patient has a bed', async () => {
    expect(
      await count(`SELECT count(*) AS n FROM beds b JOIN patients p ON p.id = b.patient_id
                   WHERE p.status NOT IN ('Admitted', 'Critical')`)
    ).toBe(0);
    expect(
      await count(`SELECT count(*) AS n FROM patients p WHERE p.status IN ('Admitted', 'Critical')
                   AND NOT EXISTS (SELECT 1 FROM beds b WHERE b.patient_id = p.id)`)
    ).toBe(0);
  });

  it('ICU beds only hold ICU patients and ward beds only hold their own department', async () => {
    expect(
      await count(`SELECT count(*) AS n FROM beds b JOIN wards w ON w.id = b.ward_id
                   JOIN patients p ON p.id = b.patient_id WHERE p.department_id <> w.department_id`)
    ).toBe(0);
  });

  it('occupancy is realistic (50-90%)', async () => {
    const occupied = await count(`SELECT count(*) AS n FROM beds WHERE status = 'Occupied'`);
    expect(occupied).toBeGreaterThanOrEqual(100);
    expect(occupied).toBeLessThanOrEqual(180);
  });

  it('has a waiting queue and nobody has waited more than 4 hours', async () => {
    const waiting = await count(`SELECT count(*) AS n FROM patients WHERE status = 'Waiting'`);
    expect(waiting).toBeGreaterThan(0);
    expect(
      await count(`SELECT count(*) AS n FROM patients WHERE status = 'Waiting'
                   AND arrived_at < '${NOW.toISOString()}'::timestamptz - interval '4 hours'`)
    ).toBe(0);
  });

  it('nothing happens in the future', async () => {
    expect(
      await count(`SELECT count(*) AS n FROM patients WHERE arrived_at > '${NOW.toISOString()}'
                   OR seen_at > '${NOW.toISOString()}' OR admitted_at > '${NOW.toISOString()}'
                   OR discharged_at > '${NOW.toISOString()}'`)
    ).toBe(0);
  });

  it('history covers at least 29 days', async () => {
    const { rows } = await db.query(`SELECT extract(epoch FROM max(arrived_at) - min(arrived_at)) / 86400 AS days FROM patients`);
    expect(Number(rows[0].days)).toBeGreaterThanOrEqual(29);
  });

  it('ER arrivals follow the baseline (about 13.7 a day)', async () => {
    const perDay = (await count(`SELECT count(*) AS n FROM patients WHERE admission_source = 'ER'`)) / 30;
    expect(perDay).toBeGreaterThan(11);
    expect(perDay).toBeLessThan(17);
  });

  it('doctors never have overlapping appointments', async () => {
    expect(
      await count(`SELECT count(*) AS n FROM appointments a JOIN appointments b
                   ON a.doctor_id = b.doctor_id AND a.id < b.id
                   AND a.starts_at < b.starts_at + make_interval(mins => b.duration_min)
                   AND b.starts_at < a.starts_at + make_interval(mins => a.duration_min)`)
    ).toBe(0);
  });

  it('new rows get ids after the seeded ones', async () => {
    const { rows } = await db.query(
      `INSERT INTO patients (name, age, gender, department_id, condition, status, priority)
       VALUES ('New', 30, 'Male', 'DEPT-007', 'Fever', 'Waiting', 'Low') RETURNING id`
    );
    expect(rows[0].id).toMatch(/^PX-\d{5}$/);
    const apt = await db.query(
      `INSERT INTO appointments (patient_id, doctor_id, starts_at, status)
       VALUES ($1, 'DOC-001', '2030-01-01T04:00:00Z', 'Scheduled') RETURNING id`, [rows[0].id]
    );
    expect(apt.rows[0].id).toMatch(/^APT-\d{5}$/);
    await db.query('DELETE FROM appointments WHERE id = $1', [apt.rows[0].id]);
    await db.query('DELETE FROM patients WHERE id = $1', [rows[0].id]);
  });

  it('writes recent activity for the dashboard feed', async () => {
    expect(await count('SELECT count(*) AS n FROM activity_log')).toBeGreaterThanOrEqual(20);
  });

  it('is deterministic for the same seed and time', async () => {
    const snapshot = async () =>
      (await db.query('SELECT id, name, status FROM patients ORDER BY id')).rows;
    const first = await snapshot();
    await seed(db.pool, { now: NOW, seed: 42 });
    expect(await snapshot()).toEqual(first);
  }, 60000);
});
