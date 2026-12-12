import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/auth.js';
import patientRoutes from './routes/patients.js';
import { errorHandler, notFound } from './middleware/errors.js';

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
  app.use(express.json());
  if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) app.use(morgan('dev'));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api/patients', patientRoutes);

  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}
