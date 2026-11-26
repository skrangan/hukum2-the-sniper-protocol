import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const isLocalDb = !connectionString || /localhost|127\.0\.0\.1/.test(connectionString);
const useSsl =
  process.env.DATABASE_SSL === 'true'
    ? { rejectUnauthorized: false }
    : process.env.DATABASE_SSL === 'false' || isLocalDb
    ? false
    : { rejectUnauthorized: false };

if (!connectionString) {
  console.warn('[DB WARNING] DATABASE_URL is not set in environment.');
}

export const pool = new pg.Pool({
  connectionString,
  ssl: useSsl,
  max: 10,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000
});

pool.on('error', (err) => {
  console.error('[DB ERROR] Unexpected error on idle PostgreSQL client', err);
});

export const query = (text: string, params?: any[]) => pool.query(text, params);
