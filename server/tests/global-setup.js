// Starts one in-memory PGlite Postgres for the whole test run and applies the migrations.
import { startLocalDb } from '../src/local-db.js';
import { migrate } from '../src/migrate.js';
import pg from 'pg';

let local;

export async function setup({ provide }) {
  local = await startLocalDb({ port: 0, dataDir: null });
  const pool = new pg.Pool({ connectionString: local.url, max: 1 });
  await migrate(pool);
  await pool.end();
  provide('dbUrl', local.url);
}

export async function teardown() {
  await local?.stop();
}
