import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const redisConfig = registerAs('redis', () => {
  const env = validateEnv(process.env);
  return {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    db: env.REDIS_DB,
    // empty options are enough: ElastiCache has a certificate that Node knows
    tls: env.REDIS_TLS === 'true' ? {} : undefined,
  };
});
