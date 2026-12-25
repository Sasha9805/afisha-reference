import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const logConfig = registerAs('log', () => {
  const env = validateEnv(process.env);
  return { json: env.LOG_FORMAT === 'json' };
});
