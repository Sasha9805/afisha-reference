import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const httpConfig = registerAs('http', () => {
  const env = validateEnv(process.env);
  const corsOrigins = env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return {
    host: env.HOST,
    port: env.PORT,
    corsOrigins,
    commit: env.GIT_SHA,
    trustProxy: env.TRUST_PROXY,
    shutdownDelayMs: env.SHUTDOWN_DELAY_MS,
    docs: env.DOCS_ENABLED === 'true',
  };
});
