import { NestFactory } from '@nestjs/core';
import type { MicroserviceOptions } from '@nestjs/microservices';
import { AppLogger } from '../common/app-logger.js';
import { limitShutdown } from '../common/limit-shutdown.js';
import { validateEnv } from '../config/env.js';
import { NotifierEnv } from './notifier.env.js';
import { NotifierModule } from './notifier.module.js';
import { notifierTransport } from './notifier.transport.js';

// the second application of this repository: no HTTP, no database
const env = validateEnv(process.env, NotifierEnv);
const app = await NestFactory.createMicroservice<MicroserviceOptions>(
  NotifierModule,
  {
    logger: new AppLogger({ json: env.LOG_FORMAT === 'json' }),
    ...notifierTransport(env),
  },
);
app.enableShutdownHooks();
limitShutdown(8000);
await app.listen();
