import mysql, { type ConnectionOptions } from 'mysql2/promise';
import { config } from '../config.js';

export const connectionOptions: ConnectionOptions = {
  host: config.DB_HOST,
  port: config.DB_PORT,
  user: config.DB_USER,
  password: config.DB_PASSWORD,
  database: config.DB_NAME,
  charset: 'utf8mb4',
  timezone: 'Z',
  ...(config.DB_SSL && { ssl: { rejectUnauthorized: true, ca: config.DB_CA_CERT || undefined } }),
};

export const pool = mysql.createPool({
  ...connectionOptions,
  connectionLimit: 5, // Aiven's free tier allows few connections
});

// TIMESTAMPs are read back as UTC, so the session has to use UTC too.
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

export function isDuplicateKey(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === 'ER_DUP_ENTRY';
}
