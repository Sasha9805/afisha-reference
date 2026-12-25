import { registerAs } from '@nestjs/config';
import { notifierTransport } from '../notifier/notifier.transport.js';
import { validateEnv } from './env.js';

export const notifierConfig = registerAs('notifier', () =>
  notifierTransport(validateEnv(process.env)),
);
