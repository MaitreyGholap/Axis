import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/auth.js';
import patientRoutes from './routes/patients.js';
import resourceRoutes from './routes/resources.js';
import appointmentRoutes from './routes/appointments.js';
import alertRoutes from './routes/alerts.js';
import dashboardRoutes from './routes/dashboard.js';
import analyticsRoutes from './routes/analytics.js';
import { errorHandler, notFound } from './middleware/errors.js';

export function createApp() {
  // Without a secret every login would 500 and every token would 401: fail loudly at startup instead.
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set (see server/.env.example)');
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
  app.use(express.json());
  if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api/patients', patientRoutes);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/alerts', alertRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api', resourceRoutes); // /departments, /doctors, /beds

  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}
