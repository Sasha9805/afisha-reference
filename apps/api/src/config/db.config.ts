import { readFileSync } from 'node:fs';
import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const dbConfig = registerAs('db', () => {
  const env = validateEnv(process.env);
  return {
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    logging: env.DB_LOG_SQL === 'true',
    // never `rejectUnauthorized: false`: the way would be encrypted, but nobody
    // would check to whom it leads
    ssl: env.DB_SSL === 'true' && {
      ca: env.DB_SSL_CA ? readFileSync(env.DB_SSL_CA, 'utf8') : undefined,
    },
  };
});
