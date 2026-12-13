import { z } from 'zod';

export const GAME_STATUSES = ['completed', 'playing', 'planned'] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

const MAX_UNSIGNED_INT = 4_294_967_295;
/** Row ids and Steam appids: both are INT UNSIGNED columns. */
export const idSchema = z.coerce.number().int().positive().max(MAX_UNSIGNED_INT);

const status = z.enum(GAME_STATUSES);
const rating = z.number().int().min(1).max(10).nullable();
const note = z
  .string()
  .trim()
  .max(500)
  .nullable()
  .transform((v) => v || null);

export const createGameSchema = z.object({
  appid: idSchema,
  status,
  rating: rating.default(null),
  note: note.default(null),
});

export const updateGameSchema = z
  .object({ status, rating, note })
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, 'nothing to update');
