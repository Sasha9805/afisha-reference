import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const scheduleConfig = registerAs('schedule', () => {
  const env = validateEnv(process.env);
  return { cronJobs: env.CRON_ENABLED === 'true' };
});
