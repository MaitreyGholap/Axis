import { inject } from 'vitest';

process.env.DATABASE_URL = inject('dbUrl');
process.env.PG_POOL_MAX = '1';
process.env.JWT_SECRET = 'test-secret';
