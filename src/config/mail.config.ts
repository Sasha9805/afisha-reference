import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const mailConfig = registerAs('mail', () => {
  const env = validateEnv(process.env);
  return {
    from: env.MAIL_FROM,
    outbox: env.MAIL_OUTBOX,
    delayMs: env.MAIL_DELAY_MS,
    worker: env.WORKER_ENABLED === 'true',
  };
});
