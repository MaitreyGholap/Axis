import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
// Mounted at /api, so login is required per route (not router.use) to keep unknown /api paths a 404.

// Inpatient departments: capacity = beds in their wards, load = occupied beds.
// OPD (outpatient): capacity = daily appointment slots, load = today's appointments (IST).
export const DEPARTMENTS_SQL = `
  SELECT d.id, d.name, d.color, d.kind,
         CASE WHEN d.kind = 'outpatient' THEN d.daily_slots ELSE count(b.id) END::int AS capacity,
         CASE WHEN d.kind = 'outpatient' THEN (
                SELECT count(*) FROM appointments a
                 WHERE a.status <> 'Cancelled'
                   AND (a.starts_at AT TIME ZONE 'Asia/Kolkata')::date = (now() AT TIME ZONE 'Asia/Kolkata')::date)
              ELSE count(b.id) FILTER (WHERE b.status = 'Occupied') END::int AS "currentLoad"
    FROM departments d
    LEFT JOIN wards w ON w.department_id = d.id
    LEFT JOIN beds b ON b.ward_id = w.id
   GROUP BY d.id
   ORDER BY d.id`;

router.get('/departments', requireAuth, async (req, res) => {
  res.json((await db.query(DEPARTMENTS_SQL)).rows);
});

router.get('/doctors', requireAuth, async (req, res) => {
  const { departmentId } = z.object({ departmentId: z.string().optional() }).parse(req.query);
  const { rows } = await db.query(
    `SELECT d.id, d.name, d.department_id AS "departmentId", d.specialization, d.status,
            to_char(d.shift_start, 'HH24:MI') AS "shiftStart", to_char(d.shift_end, 'HH24:MI') AS "shiftEnd",
            count(p.id)::int AS "patientLoad"
       FROM doctors d
       LEFT JOIN patients p ON p.doctor_id = d.id AND p.status IN ('Admitted', 'Critical')
      WHERE $1::text IS NULL OR d.department_id = $1
      GROUP BY d.id
      ORDER BY d.id`,
    [departmentId ?? null]
  );
  res.json(rows.map(({ shiftStart, shiftEnd, ...d }) => ({ ...d, shift: { start: shiftStart, end: shiftEnd } })));
});

router.get('/beds', requireAuth, async (req, res) => {
  const { type } = z.object({ type: z.enum(['ICU', 'General', 'Private']).optional() }).parse(req.query);
  const { rows } = await db.query(
    `SELECT b.id, w.name AS ward, w.id AS "wardId", w.department_id AS "departmentId", b.type, b.status,
            b.patient_id AS "patientId", p.name AS "patientName"
       FROM beds b
       JOIN wards w ON w.id = b.ward_id
       LEFT JOIN patients p ON p.id = b.patient_id
      WHERE $1::text IS NULL OR b.type = $1
      ORDER BY b.id`,
    [type ?? null]
  );
  res.json(rows);
});

router.get('/beds/summary', requireAuth, async (req, res) => {
  const { rows } = await db.query(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status = 'Occupied')::int AS occupied,
            count(*) FILTER (WHERE status = 'Available')::int AS available,
            count(*) FILTER (WHERE status = 'Maintenance')::int AS maintenance
       FROM beds`
  );
  const s = rows[0];
  res.json({ ...s, utilizationRate: s.total ? Math.round((s.occupied / s.total) * 100) : 0 });
});

export default router;
