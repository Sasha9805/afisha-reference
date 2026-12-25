import { registerAs } from '@nestjs/config';
import { validateEnv } from './env.js';

export const httpConfig = registerAs('http', () => {
  const env = validateEnv(process.env);
  return { host: env.HOST, port: env.PORT };
});
