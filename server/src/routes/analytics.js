import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db.js';
import { AppError } from '../middleware/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { dailyFlow, analyticsUpdatedAt } from '../services/metrics.js';

const router = Router();
router.use(requireAuth);

// Keys written by the Python analytics job (analytics/axis_analytics/run.py).
export const ANALYTICS_KEYS = [
  'wait_distribution', 'wait_by_urgency_stage', 'wait_heatmap', 'nurse_ratio_effect', 'lwbs_by_urgency',
  'arrival_profile', 'admission_rate_by_urgency', 'los_by_department', 'dept_efficiency',
  'bed_forecast', 'recommendations',
];

router.get('/trends', async (req, res) => {
  const { days } = z.object({ days: z.coerce.number().int().min(1).max(90).default(14) }).parse(req.query);
  res.json(await dailyFlow(days));
});

// When the hourly job last finished successfully (null if it never has). Shown in the top bar.
router.get('/status', async (req, res) => {
  res.json({ updatedAt: await analyticsUpdatedAt() });
});

router.get('/:key', async (req, res) => {
  const { key } = req.params;
  if (!ANALYTICS_KEYS.includes(key)) throw new AppError(404, 'NOT_FOUND', `Unknown analytics key ${key}`);
  const { rows } = await db.query(`SELECT data, computed_at FROM analytics_results WHERE key = $1`, [key]);
  res.json({ key, data: rows[0]?.data ?? null, computedAt: rows[0]?.computed_at ?? null });
});

export default router;
