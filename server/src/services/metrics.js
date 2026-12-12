// Dashboard numbers, one SQL query each so every metric can be explained on its own.
// "Now" = the last 24 hours; each delta compares with the 24 hours before that.
import { db } from '../db.js';

// Percentage change, rounded; null when there is nothing to compare with.
export function pctChange(current, previous) {
  if (previous === null || previous === undefined || Number(previous) === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

// Patients in a bed now, and how many were in a bed exactly 24 hours ago.
export async function activePatients() {
  const { rows } = await db.query(`
    SELECT count(*) FILTER (WHERE status IN ('Admitted', 'Critical'))::int AS now,
           count(*) FILTER (WHERE admitted_at <= now() - interval '24 hours'
                              AND (discharged_at IS NULL OR discharged_at > now() - interval '24 hours'))::int AS day_ago
      FROM patients`);
  return rows[0];
}

export async function totalBeds() {
  const { rows } = await db.query(`SELECT count(*)::int AS n FROM beds`);
  return rows[0].n;
}

// Inpatient admissions and discharges in the last 24h and the 24h before.
export async function admissionsAndDischarges() {
  const { rows } = await db.query(`
    SELECT count(*) FILTER (WHERE admitted_at > now() - interval '24 hours')::int AS admissions,
           count(*) FILTER (WHERE admitted_at > now() - interval '48 hours'
                              AND admitted_at <= now() - interval '24 hours')::int AS admissions_prev,
           count(*) FILTER (WHERE admitted_at IS NOT NULL AND status = 'Discharged'
                              AND discharged_at > now() - interval '24 hours')::int AS discharges,
           count(*) FILTER (WHERE admitted_at IS NOT NULL AND status = 'Discharged'
                              AND discharged_at > now() - interval '48 hours'
                              AND discharged_at <= now() - interval '24 hours')::int AS discharges_prev
      FROM patients`);
  return rows[0];
}

// Average minutes from arrival to being seen, for ER patients seen in each window.
export async function averageWait() {
  const { rows } = await db.query(`
    SELECT avg(extract(epoch FROM seen_at - arrived_at) / 60)
             FILTER (WHERE seen_at > now() - interval '24 hours') AS now,
           avg(extract(epoch FROM seen_at - arrived_at) / 60)
             FILTER (WHERE seen_at > now() - interval '48 hours' AND seen_at <= now() - interval '24 hours') AS prev
      FROM patients
     WHERE admission_source = 'ER' AND seen_at IS NOT NULL`);
  return { now: rows[0].now === null ? 0 : Number(rows[0].now), prev: rows[0].prev === null ? null : Number(rows[0].prev) };
}

// Patients per on-duty doctor, against a planning ratio of 8 patients per doctor.
export const PATIENTS_PER_DOCTOR = 8;
export async function doctorUtilisation() {
  const { rows } = await db.query(`
    SELECT (SELECT count(*) FROM patients WHERE status IN ('Admitted', 'Critical') AND doctor_id IS NOT NULL)::int AS patients,
           (SELECT count(*) FROM doctors WHERE status <> 'Off-Duty')::int AS doctors`);
  const { patients, doctors } = rows[0];
  if (!doctors) return 0;
  return Math.min(100, Math.round((patients / (doctors * PATIENTS_PER_DOCTOR)) * 100));
}

// Admissions and discharges per IST calendar day for the last `days` days (today included).
export async function dailyFlow(days) {
  const { rows } = await db.query(`
    WITH days AS (
      SELECT generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date - ($1::int - 1),
                             (now() AT TIME ZONE 'Asia/Kolkata')::date, interval '1 day')::date AS day
    )
    SELECT to_char(d.day, 'Mon FMDD') AS date,
           (SELECT count(*) FROM patients p
             WHERE (p.admitted_at AT TIME ZONE 'Asia/Kolkata')::date = d.day)::int AS admissions,
           (SELECT count(*) FROM patients p
             WHERE p.admitted_at IS NOT NULL AND p.status = 'Discharged'
               AND (p.discharged_at AT TIME ZONE 'Asia/Kolkata')::date = d.day)::int AS discharges
      FROM days d
     ORDER BY d.day`, [days]);
  return rows;
}

export async function recentActivity(limit = 20) {
  const { rows } = await db.query(
    `SELECT id::text, type, message, created_at AS timestamp FROM activity_log ORDER BY created_at DESC, id DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function analyticsUpdatedAt() {
  const { rows } = await db.query(`SELECT max(ran_at) AS at FROM analytics_runs WHERE status = 'ok'`);
  return rows[0].at;
}

export async function dashboardMetrics() {
  const [active, beds, flow, wait, docUtil] = await Promise.all([
    activePatients(), totalBeds(), admissionsAndDischarges(), averageWait(), doctorUtilisation(),
  ]);
  const occupancy = beds ? Math.round((active.now / beds) * 1000) / 10 : 0;
  const occupancyDayAgo = beds ? (active.day_ago / beds) * 100 : 0;
  return {
    activePatients: active.now,
    activePatientsDelta: pctChange(active.now, active.day_ago),
    bedOccupancy: occupancy,
    bedOccupancyDelta: pctChange(occupancy, occupancyDayAgo),
    avgWaitTime: Math.round(wait.now),
    avgWaitTimeDelta: pctChange(wait.now, wait.prev),
    doctorUtil: docUtil,
    doctorUtilDelta: null,
    dailyAdmissions: flow.admissions,
    dailyAdmissionsDelta: pctChange(flow.admissions, flow.admissions_prev),
    dailyDischarges: flow.discharges,
    dailyDischargesDelta: pctChange(flow.discharges, flow.discharges_prev),
  };
}
