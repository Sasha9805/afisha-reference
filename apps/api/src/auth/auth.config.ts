import { registerAs } from '@nestjs/config';
import { validateEnv } from '../config/env.js';

export const authConfig = registerAs('auth', () => {
  const env = validateEnv(process.env);
  return {
    jwtSecret: env.JWT_SECRET,
    accessTokenTtl: env.ACCESS_TOKEN_TTL, // seconds
    refreshTokenTtlDays: env.REFRESH_TOKEN_TTL_DAYS,
  };
});
