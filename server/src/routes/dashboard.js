import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { DEPARTMENTS_SQL } from './resources.js';
import { dashboardMetrics, dailyFlow, recentActivity, analyticsUpdatedAt } from '../services/metrics.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  const [metrics, flowData, departments, activities, updatedAt] = await Promise.all([
    dashboardMetrics(), dailyFlow(7), db.query(DEPARTMENTS_SQL), recentActivity(20), analyticsUpdatedAt(),
  ]);
  res.json({ metrics, flowData, departmentData: departments.rows, activities, analyticsUpdatedAt: updatedAt });
});

export default router;
