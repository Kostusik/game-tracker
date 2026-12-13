import { readdir, readFile } from 'node:fs/promises';
import mysql, { type RowDataPacket } from 'mysql2/promise';
import { isMain } from '../main-module.js';
import { connectionOptions, pool } from './pool.js';

const MIGRATIONS_DIR = new URL('../../migrations/', import.meta.url);

/** Applies every migrations/*.sql file that has not run yet, in filename order. */
export async function migrate(): Promise<string[]> {
  const connection = await mysql.createConnection({ ...connectionOptions, multipleStatements: true });
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name       VARCHAR(190) NOT NULL PRIMARY KEY,
        applied_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`);
    const [rows] = await connection.query<RowDataPacket[]>('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map((row) => row['name'] as string));
    const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();

    const ran: string[] = [];
    for (const file of files) {
      if (applied.has(file)) continue;
      await connection.query(await readFile(new URL(file, MIGRATIONS_DIR), 'utf8'));
      await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
      ran.push(file);
    }
    return ran;
  } finally {
    await connection.end();
  }
}

if (isMain(import.meta.url)) {
  const ran = await migrate();
  console.log(ran.length ? `Applied: ${ran.join(', ')}` : 'Database is up to date.');
  await pool.end();
}
