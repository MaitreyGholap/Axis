// Local Postgres with nothing to install: PGlite (Postgres compiled to WebAssembly) served over
// the normal Postgres wire protocol, so `pg` and Python's pg8000 connect to it like any database.
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export async function startLocalDb({ port = 5433, dataDir = null } = {}) {
  const pglite = dataDir ? await PGlite.create(dataDir) : await PGlite.create();
  const server = new PGLiteSocketServer({ db: pglite, port, host: '127.0.0.1', maxConnections: 10 });
  await server.start();
  const actualPort = server.server.address().port;
  return {
    url: `postgres://postgres@127.0.0.1:${actualPort}/postgres`,
    async stop() {
      await server.stop();
      await pglite.close();
    },
  };
}

// `npm run db` keeps a database in server/.pglite between runs.
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const port = Number(process.env.PGLITE_PORT || 5433);
  // PGLITE_DATA_DIR=memory gives a throwaway in-memory database (used by the Python tests).
  const dataDir = process.env.PGLITE_DATA_DIR === 'memory'
    ? null
    : path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.pglite');
  const local = await startLocalDb({ port, dataDir });
  console.log(`Local Postgres ready: DATABASE_URL=${local.url}`);
  const shutdown = async () => {
    await local.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
