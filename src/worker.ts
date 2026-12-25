import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { createLogger } from './common/app-logger.js';
import { limitShutdown } from './common/limit-shutdown.js';

// The same modules, but no port: only the queue and the tasks by time.
// The API next to it runs with WORKER_ENABLED=false and CRON_ENABLED=false
const logger = createLogger();
const app = await NestFactory.createApplicationContext(AppModule, { logger });
app.enableShutdownHooks();
limitShutdown(8000);
logger.log('The worker waits for jobs', 'Worker');
