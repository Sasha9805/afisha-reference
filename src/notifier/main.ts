import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppLogger } from '../common/app-logger.js';
import { validateEnv } from '../config/env.js';
import { NotifierEnv } from './notifier.env.js';
import { NotifierModule } from './notifier.module.js';

// the second application of this repository: no HTTP, no database
const env = validateEnv(process.env, NotifierEnv);
const app = await NestFactory.createMicroservice<MicroserviceOptions>(
  NotifierModule,
  {
    logger: new AppLogger({ json: env.LOG_FORMAT === 'json' }),
    transport: Transport.TCP,
    options: { host: env.NOTIFIER_HOST, port: env.NOTIFIER_PORT },
  },
);
app.enableShutdownHooks();
await app.listen();
