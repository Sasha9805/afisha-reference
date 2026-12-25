import { registerAs } from '@nestjs/config';
import { validateEnv } from '../config/env.js';

export const eventsConfig = registerAs('events', () => {
  const env = validateEnv(process.env);
  return { maxCapacity: env.EVENTS_MAX_CAPACITY };
});
