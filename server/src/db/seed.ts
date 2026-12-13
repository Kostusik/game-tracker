import bcrypt from 'bcryptjs';
import type { ResultSetHeader } from 'mysql2/promise';
import { BCRYPT_ROUNDS } from '../auth/password.js';
import { isMain } from '../main-module.js';
import { DEMO_EMAIL, DEMO_PASSWORD, demoGames } from './demo-data.js';
import { pool } from './pool.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Creates the demo account, or restores it to its original password and list. */
export async function seedDemo(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    // LAST_INSERT_ID(id) makes insertId the existing row's id on update.
    const [user] = await connection.execute<ResultSetHeader>(
      `INSERT INTO users (email, password_hash) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), password_hash = VALUES(password_hash)`,
      [DEMO_EMAIL, passwordHash],
    );
    await connection.execute('DELETE FROM games WHERE user_id = ?', [user.insertId]);
    const rows = demoGames.map((game, i) => [
      user.insertId,
      game.appid,
      game.name,
      game.coverUrl,
      game.status,
      game.rating ?? null,
      game.note ?? null,
      new Date(Date.now() - (i * 9 + 2) * DAY_MS),
    ]);
    await connection.query(
      'INSERT INTO games (user_id, appid, name, cover_url, status, rating, note, added_at) VALUES ?',
      [rows],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

if (isMain(import.meta.url)) {
  await seedDemo();
  console.log(`Demo account ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  await pool.end();
}
