import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const notifierConfig = registerAs('notifier', () => {
  const env = validateEnv(process.env);
  return { host: env.NOTIFIER_HOST, port: env.NOTIFIER_PORT };
});
