import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { AppError } from '../middleware/errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { logActivity } from '../services/activity.js';

const router = Router();
router.use(requireAuth);

const APPOINTMENT_SELECT = `
  SELECT a.id, a.patient_id AS "patientId", p.name AS "patientName",
         a.doctor_id AS "doctorId", d.name AS "doctorName", d.department_id AS "departmentId",
         a.starts_at AS date, a.duration_min AS duration, a.status, a.notes
    FROM appointments a
    JOIN patients p ON p.id = a.patient_id
    JOIN doctors d ON d.id = a.doctor_id`;

async function getAppointment(id, client = db) {
  const { rows } = await client.query(`${APPOINTMENT_SELECT} WHERE a.id = $1`, [id]);
  if (!rows[0]) throw new AppError(404, 'NOT_FOUND', 'Appointment not found');
  return rows[0];
}

// Throws DOCTOR_BUSY if the doctor already has a (non-cancelled) appointment overlapping this one.
// The doctor row is locked first so two bookings for the same doctor can't slip in at the same time.
async function assertDoctorFree(client, { doctorId, startsAt, duration, ignoreId = null }) {
  await client.query('SELECT 1 FROM doctors WHERE id = $1 FOR UPDATE', [doctorId]);
  const { rows } = await client.query(
    `SELECT 1 FROM appointments
      WHERE doctor_id = $1 AND status <> 'Cancelled' AND id IS DISTINCT FROM $4
        AND starts_at < $2::timestamptz + make_interval(mins => $3)
        AND $2::timestamptz < starts_at + make_interval(mins => duration_min)
      LIMIT 1`,
    [doctorId, startsAt, duration, ignoreId]
  );
  if (rows.length) throw new AppError(409, 'DOCTOR_BUSY', 'The doctor already has an appointment at that time');
}

router.get('/', async (req, res) => {
  const { date } = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }).parse(req.query);
  const { rows } = date
    ? await db.query(
      `${APPOINTMENT_SELECT} WHERE (a.starts_at AT TIME ZONE 'Asia/Kolkata')::date = $1::date ORDER BY a.starts_at`,
      [date])
    : await db.query(
      `${APPOINTMENT_SELECT} WHERE a.starts_at BETWEEN now() - interval '14 days' AND now() + interval '14 days'
       ORDER BY a.starts_at`);
  res.json(rows);
});

const newAppointment = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  date: z.string().datetime({ offset: true }),
  duration: z.coerce.number().int().min(5).max(240).default(30),
  notes: z.string().default(''),
});

router.post('/', requireRole('Receptionist', 'Admin'), async (req, res) => {
  const body = newAppointment.parse(req.body);
  const appointment = await db.withTransaction(async (client) => {
    await assertDoctorFree(client, { doctorId: body.doctorId, startsAt: body.date, duration: body.duration });
    const { rows } = await client.query(
      `INSERT INTO appointments (patient_id, doctor_id, starts_at, duration_min, status, notes)
       VALUES ($1, $2, $3, $4, 'Scheduled', $5) RETURNING id`,
      [body.patientId, body.doctorId, body.date, body.duration, body.notes]
    );
    const a = await getAppointment(rows[0].id, client);
    await logActivity(client, 'Appointment', `${a.patientName} booked with ${a.doctorName}`);
    return a;
  });
  res.status(201).json(appointment);
});

const appointmentUpdate = z.object({
  doctorId: z.string().min(1).optional(),
  date: z.string().datetime({ offset: true }).optional(),
  duration: z.coerce.number().int().min(5).max(240).optional(),
  status: z.enum(['Scheduled', 'In-Progress', 'Completed', 'Cancelled']).optional(),
  notes: z.string().optional(),
});

router.patch('/:id', requireRole('Receptionist', 'Doctor', 'Admin'), async (req, res) => {
  const body = appointmentUpdate.parse(req.body);
  const appointment = await db.withTransaction(async (client) => {
    const current = await getAppointment(req.params.id, client);
    const next = {
      doctorId: body.doctorId ?? current.doctorId,
      startsAt: body.date ?? current.date,
      duration: body.duration ?? current.duration,
      status: body.status ?? current.status,
    };
    if (next.status !== 'Cancelled') {
      await assertDoctorFree(client, { ...next, ignoreId: current.id });
    }
    await client.query(
      `UPDATE appointments SET doctor_id = $2, starts_at = $3, duration_min = $4, status = $5,
              notes = COALESCE($6, notes) WHERE id = $1`,
      [current.id, next.doctorId, next.startsAt, next.duration, next.status, body.notes ?? null]
    );
    return getAppointment(current.id, client);
  });
  res.json(appointment);
});

export default router;
