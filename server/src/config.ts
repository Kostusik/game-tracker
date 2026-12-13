import { existsSync } from 'node:fs';
import { z } from 'zod';

if (existsSync('.env')) process.loadEnvFile('.env');

const bool = z.enum(['true', 'false']).transform((v) => v === 'true');

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),

  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1),
  DB_SSL: bool.default(false),
  DB_CA_CERT: z
    .string()
    .default('')
    .transform((v) => v.replaceAll('\\n', '\n')),

  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  JWT_EXPIRES_DAYS: z.coerce.number().positive().default(7),

  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),

  STEAM_CACHE_HOURS: z.coerce.number().positive().default(24),
  STEAM_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),

  SEED_DEMO: bool.default(false),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error(`Invalid environment. Check server/.env (see .env.example).\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const config = parsed.data;
