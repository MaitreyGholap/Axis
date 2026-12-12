import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { AppError } from '../middleware/errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { logActivity } from '../services/activity.js';

const router = Router();
router.use(requireAuth);

// One SELECT used everywhere so every endpoint returns patients in the same shape.
// waitTime = minutes from arrival until seen (or until now, if still waiting).
export const PATIENT_SELECT = `
  SELECT p.id, p.name, p.age, p.gender, p.contact,
         p.department_id AS "departmentId", p.doctor_id AS "doctorId",
         p.condition, p.status, p.priority, p.vitals,
         b.id AS "bedId",
         p.arrived_at AS "arrivalDate", p.admitted_at AS "admissionDate", p.discharged_at AS "dischargeDate",
         p.admission_source AS "admissionSource",
         round(extract(epoch FROM coalesce(p.seen_at, now()) - p.arrived_at) / 60)::int AS "waitTime"
    FROM patients p
    LEFT JOIN beds b ON b.patient_id = p.id`;

async function getPatient(id, client = db) {
  const { rows } = await client.query(`${PATIENT_SELECT} WHERE p.id = $1`, [id]);
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Patient not found');
  return rows[0];
}

const listQuery = z.object({
  search: z.string().trim().optional(),
  departmentId: z.string().optional(),
  status: z.enum(['Waiting', 'Admitted', 'Critical', 'Discharged']).optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(300),
});

router.get('/', async (req, res) => {
  const q = listQuery.parse(req.query);
  const where = [];
  const params = [];
  if (q.search) {
    params.push(`%${q.search}%`);
    where.push(`(p.name ILIKE $${params.length} OR p.id ILIKE $${params.length})`);
  }
  if (q.departmentId) {
    params.push(q.departmentId);
    where.push(`p.department_id = $${params.length}`);
  }
  if (q.status) {
    params.push(q.status);
    where.push(`p.status = $${params.length}`);
  }
  params.push(q.limit);
  const { rows } = await db.query(
    `${PATIENT_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY p.arrived_at DESC LIMIT $${params.length}`,
    params
  );
  res.json(rows);
});

// Waiting patients: most urgent first, then whoever has waited longest.
router.get('/queue', async (req, res) => {
  const { rows } = await db.query(`${PATIENT_SELECT}
    WHERE p.status = 'Waiting'
    ORDER BY CASE p.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END, p.arrived_at`);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  res.json(await getPatient(req.params.id));
});

const newPatient = z.object({
  name: z.string().trim().min(1),
  age: z.coerce.number().int().min(0).max(120),
  gender: z.enum(['Male', 'Female', 'Other']),
  contact: z.string().trim().optional(),
  departmentId: z.string().min(1),
  condition: z.string().trim().min(1),
  priority: z.enum(['High', 'Medium', 'Low']).default('Medium'),
});

router.post('/', requireRole('Receptionist', 'Admin'), async (req, res) => {
  const body = newPatient.parse(req.body);
  const patient = await db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO patients (name, age, gender, contact, department_id, condition, priority, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Waiting') RETURNING id`,
      [body.name, body.age, body.gender, body.contact ?? null, body.departmentId, body.condition, body.priority]
    );
    await logActivity(client, 'Registration', `${body.name} registered (${body.priority} priority)`);
    return getPatient(rows[0].id, client);
  });
  res.status(201).json(patient);
});

const vitals = z.object({
  bp: z.string().regex(/^\d{2,3}\/\d{2,3}$/),
  heartRate: z.coerce.number().int().min(20).max(250),
  temp: z.union([z.string(), z.number()]).transform(String),
  spO2: z.coerce.number().int().min(50).max(100),
});

// Only in-bed changes here. Admit/transfer/discharge have their own endpoints because they move beds.
const patientUpdate = z.object({
  status: z.enum(['Admitted', 'Critical']).optional(),
  priority: z.enum(['High', 'Medium', 'Low']).optional(),
  vitals: vitals.optional(),
  doctorId: z.string().nullable().optional(),
  condition: z.string().trim().min(1).optional(),
}).strict();

router.patch('/:id', requireRole('Doctor', 'Admin'), async (req, res) => {
  const body = patientUpdate.parse(req.body);
  const current = await getPatient(req.params.id);
  if (body.status && !['Admitted', 'Critical'].includes(current.status)) {
    throw new AppError(409, 'PATIENT_NOT_ADMITTED', 'Only admitted patients can be marked Admitted or Critical');
  }
  await db.query(
    `UPDATE patients SET
       status    = COALESCE($2, status),
       priority  = COALESCE($3, priority),
       vitals    = COALESCE($4::jsonb, vitals),
       doctor_id = CASE WHEN $5::boolean THEN $6 ELSE doctor_id END,
       condition = COALESCE($7, condition)
     WHERE id = $1`,
    [req.params.id, body.status ?? null, body.priority ?? null, body.vitals ? JSON.stringify(body.vitals) : null,
      body.doctorId !== undefined, body.doctorId ?? null, body.condition ?? null]
  );
  res.json(await getPatient(req.params.id));
});

const bedBody = z.object({ bedId: z.string().min(1) });

// Bed moves: the SQL function locks the bed row, so two people can never get the same bed.
async function moveBed(req, res, sqlFn, type, describe) {
  const params = sqlFn === 'discharge_patient' ? [req.params.id] : [req.params.id, bedBody.parse(req.body).bedId];
  const placeholders = params.map((_, i) => `$${i + 1}`).join(', ');
  const patient = await db.withTransaction(async (client) => {
    await client.query(`SELECT ${sqlFn}(${placeholders})`, params);
    const p = await getPatient(req.params.id, client);
    await logActivity(client, type, describe(p));
    return p;
  });
  res.json(patient);
}

router.post('/:id/admit', requireRole('Receptionist', 'Admin'), (req, res) =>
  moveBed(req, res, 'admit_patient', 'Admission', (p) => `${p.name} admitted to ${p.bedId}`));

router.post('/:id/transfer', requireRole('Doctor', 'Admin'), (req, res) =>
  moveBed(req, res, 'transfer_patient', 'Transfer', (p) => `${p.name} moved to ${p.bedId}`));

router.post('/:id/discharge', requireRole('Doctor', 'Admin'), (req, res) =>
  moveBed(req, res, 'discharge_patient', 'Discharge', (p) => `${p.name} discharged`));

export default router;
