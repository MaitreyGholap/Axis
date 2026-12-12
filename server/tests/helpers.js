import { db } from '../src/db.js';

// Empties every table (except migration bookkeeping) so each test file starts clean.
export async function resetDb() {
  const { rows } = await db.query(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'schema_migrations'`
  );
  if (rows.length) {
    await db.query(`TRUNCATE ${rows.map((r) => `"${r.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`);
  }
}

// Smallest hospital that the bed functions can work on: 1 department, 1 ward, 3 beds, 3 patients.
export async function insertMiniHospital() {
  await db.query(`INSERT INTO departments (id, name, color, kind) VALUES ('DEPT-001', 'Emergency', 'rose', 'inpatient')`);
  await db.query(`INSERT INTO wards (id, name, department_id) VALUES ('WARD-A', 'Ward A', 'DEPT-001')`);
  await db.query(`INSERT INTO beds (id, ward_id, type, status) VALUES
    ('BED-1', 'WARD-A', 'General', 'Available'),
    ('BED-2', 'WARD-A', 'General', 'Available'),
    ('BED-3', 'WARD-A', 'General', 'Maintenance')`);
  await db.query(`INSERT INTO patients (id, name, age, gender, department_id, condition, status, priority, arrived_at) VALUES
    ('PX-0001', 'Aarav Kumar', 40, 'Male', 'DEPT-001', 'Fever', 'Waiting', 'High', now() - interval '30 minutes'),
    ('PX-0002', 'Diya Shah', 30, 'Female', 'DEPT-001', 'Fracture', 'Waiting', 'Medium', now() - interval '20 minutes'),
    ('PX-0003', 'Kabir Rao', 50, 'Male', 'DEPT-001', 'Asthma Attack', 'Waiting', 'Low', now() - interval '10 minutes')`);
}

import request from 'supertest';
import { seed } from '../src/seed/seed.js';

export const SEED_NOW = new Date('2026-12-12T09:00:00Z');

export async function seedDb(now = new Date()) {
  // vitest passes its own argument when this is used directly as a hook
  await seed(db.pool, { now: now instanceof Date ? now : new Date(), seed: 42 });
}

const EMAILS = {
  Admin: 'admin@axis.health',
  Doctor: 'doctor@axis.health',
  Receptionist: 'reception@axis.health',
};

export async function loginAs(app, role) {
  const res = await request(app).post('/api/auth/login').send({ email: EMAILS[role], password: 'password123' });
  if (res.status !== 200) throw new Error(`login as ${role} failed: ${res.status}`);
  return res.body.token;
}
