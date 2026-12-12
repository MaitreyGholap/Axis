import { ZodError } from 'zod';

// Throw this from a route for an expected failure, e.g. throw new AppError(404, 'NOT_FOUND').
export class AppError extends Error {
  constructor(status, code, message) {
    super(message ?? code);
    this.status = status;
    this.code = code;
  }
}

// Error codes raised by the SQL bed functions (RAISE EXCEPTION 'BED_TAKEN') -> HTTP status.
const DB_ERRORS = {
  NOT_FOUND: 404,
  BED_TAKEN: 409,
  BED_UNAVAILABLE: 409,
  PATIENT_NOT_WAITING: 409,
  PATIENT_NOT_ADMITTED: 409,
};

const DB_MESSAGES = {
  NOT_FOUND: 'Patient or bed not found',
  BED_TAKEN: 'That bed was just taken by someone else',
  BED_UNAVAILABLE: 'That bed is under maintenance',
  PATIENT_NOT_WAITING: 'This patient is not in the waiting queue',
  PATIENT_NOT_ADMITTED: 'This patient does not have a bed',
};

export function notFound(req, res) {
  res.status(404).json({ error: 'NOT_FOUND', message: `No route ${req.method} ${req.path}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'VALIDATION', message: 'Invalid request', issues: err.issues });
  }
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }
  // PL/pgSQL RAISE EXCEPTION arrives with SQLSTATE P0001 and our code as the message.
  if (err.code === 'P0001' && DB_ERRORS[err.message]) {
    return res.status(DB_ERRORS[err.message]).json({ error: err.message, message: DB_MESSAGES[err.message] });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'VALIDATION', message: 'Body is not valid JSON' });
  }
  console.error(err);
  return res.status(500).json({ error: 'SERVER_ERROR', message: 'Something went wrong' });
}
