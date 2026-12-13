import { createDB } from 'mysql-memory-server';

/** Runs the suite against a real, throwaway MySQL. Values set here win over server/.env. */
export default async function setup() {
  const db = await createDB({ version: '8.4.x', dbName: 'game_tracker_test', xEnabled: 'OFF' });
  Object.assign(process.env, {
    DB_HOST: '127.0.0.1',
    DB_PORT: String(db.port),
    DB_USER: db.username,
    DB_PASSWORD: '',
    DB_NAME: db.dbName,
    DB_SSL: 'false',
    JWT_SECRET: 'test-secret-test-secret-test-secret!',
    SEED_DEMO: 'false',
  });
  const { migrate } = await import('../src/db/migrate.js');
  const first = await migrate();
  const second = await migrate();
  if (first.length === 0 || second.length !== 0) throw new Error('Migrations must apply exactly once.');
  const { pool } = await import('../src/db/pool.js');
  await pool.end();
  return () => db.stop();
}
