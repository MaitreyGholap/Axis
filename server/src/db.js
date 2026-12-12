// One shared connection pool. Every query in the server goes through db.query or db.withTransaction.
import pg from 'pg';

let pool;

function getPool() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set (run `npm run db` for a local database)');
    const isLocal = /@(127\.0\.0\.1|localhost)[:/]/.test(url);
    pool = new pg.Pool({
      connectionString: url,
      // Serverless functions should hold at most one connection each.
      max: process.env.VERCEL ? 1 : Number(process.env.PG_POOL_MAX || 5),
      ssl: isLocal ? undefined : { rejectUnauthorized: true }, // Neon has a valid certificate: verify it
    });
  }
  return pool;
}

export const db = {
  get pool() {
    return getPool();
  },

  query(text, params) {
    return getPool().query(text, params);
  },

  // Runs fn(client) inside BEGIN/COMMIT on one connection; any error rolls everything back.
  async withTransaction(fn) {
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async end() {
    if (pool) {
      await pool.end();
      pool = undefined;
    }
  },
};
