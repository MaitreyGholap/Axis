import { Router } from 'express';
import { db } from '../db.js';
import { AppError } from '../middleware/errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// Alerts are raised and resolved by the Python analytics job. Here we only show and dismiss them.
router.get('/', async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, severity, message, department_id AS "departmentId", created_at AS timestamp
       FROM alerts
      WHERE resolved_at IS NULL AND dismissed_at IS NULL
      ORDER BY created_at DESC`
  );
  res.json(rows);
});

router.get('/recommendations', async (req, res) => {
  const { rows } = await db.query(`SELECT data FROM analytics_results WHERE key = 'recommendations'`);
  res.json(rows[0]?.data ?? []);
});

router.post('/:id/dismiss', requireRole('Admin'), async (req, res) => {
  const { rowCount } = await db.query(
    `UPDATE alerts SET dismissed_at = now() WHERE id = $1 AND dismissed_at IS NULL`, [req.params.id]
  );
  if (!rowCount) throw new AppError(404, 'NOT_FOUND', 'Alert not found');
  res.json({ success: true });
});

export default router;
