import { Router } from 'express';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { isDuplicateKey, pool } from '../db/pool.js';
import { ApiError } from '../errors.js';
import { requireAuth, userIdOf } from '../middleware/auth.js';
import { steamLimiter } from '../middleware/rate-limit.js';
import { getSteamApp } from '../steam/client.js';
import { createGameSchema, idSchema, updateGameSchema } from './schema.js';

const COLUMNS = 'id, appid, name, cover_url AS coverUrl, status, rating, note, added_at AS addedAt';

/** Steam app types that belong on a list of games (not soundtracks, software or videos). */
const TRACKABLE_TYPES = new Set(['game', 'dlc', 'mod', 'demo']);

const notFound = () => new ApiError(404, 'GAME_NOT_FOUND', 'This game is not on your list.');

async function findGame(userId: number, id: number): Promise<RowDataPacket> {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT ${COLUMNS} FROM games WHERE id = ? AND user_id = ?`,
    [id, userId],
  );
  if (!rows[0]) throw notFound();
  return rows[0];
}

export const gamesRouter = Router();
gamesRouter.use(requireAuth);

gamesRouter.get('/', async (_req, res) => {
  const [games] = await pool.execute<RowDataPacket[]>(
    `SELECT ${COLUMNS} FROM games WHERE user_id = ? ORDER BY added_at DESC, id DESC`,
    [userIdOf(res)],
  );
  res.json({ games });
});

gamesRouter.post('/', steamLimiter, async (req, res) => {
  const userId = userIdOf(res);
  const body = createGameSchema.parse(req.body);

  // Name and cover come from Steam, never from the request.
  const app = await getSteamApp(body.appid);
  if (!TRACKABLE_TYPES.has(app.type)) {
    throw new ApiError(422, 'NOT_A_GAME', 'Only games can be added to the list.');
  }

  try {
    const [result] = await pool.execute<ResultSetHeader>(
      'INSERT INTO games (user_id, appid, name, cover_url, status, rating, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, app.appid, app.name.slice(0, 255), app.coverUrl, body.status, body.rating, body.note],
    );
    res.status(201).json({ game: await findGame(userId, result.insertId) });
  } catch (error) {
    if (isDuplicateKey(error)) throw new ApiError(409, 'ALREADY_ADDED', 'This game is already on your list.');
    throw error;
  }
});

gamesRouter.patch('/:id', async (req, res) => {
  const userId = userIdOf(res);
  const id = idSchema.parse(req.params.id);
  const patch = updateGameSchema.parse(req.body);

  // Keys come from the schema (status, rating, note), so they are safe as column names.
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  await pool.execute(
    `UPDATE games SET ${keys.map((key) => `${key} = ?`).join(', ')} WHERE id = ? AND user_id = ?`,
    [...keys.map((key) => patch[key] ?? null), id, userId],
  );
  res.json({ game: await findGame(userId, id) });
});

gamesRouter.delete('/:id', async (req, res) => {
  const [result] = await pool.execute<ResultSetHeader>('DELETE FROM games WHERE id = ? AND user_id = ?', [
    idSchema.parse(req.params.id),
    userIdOf(res),
  ]);
  if (result.affectedRows === 0) throw notFound();
  res.status(204).end();
});
