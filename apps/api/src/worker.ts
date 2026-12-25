import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { createLogger } from './common/app-logger.js';
import { startHeartbeat } from './common/heartbeat.js';
import { limitShutdown } from './common/limit-shutdown.js';
import { validateEnv } from './config/env.js';
import { NotificationsProcessor } from './notifications/notifications.processor.js';

// The same modules, but no port: only the queue and the tasks by time.
// The API next to it runs with WORKER_ENABLED=false and CRON_ENABLED=false
const logger = createLogger();
const app = await NestFactory.createApplicationContext(AppModule, { logger });
app.enableShutdownHooks();
limitShutdown(8000);

// Nest does not wait for Redis. With a wrong address or without TLS this line
// waits for ever, there is no heartbeat, and the deploy is seen as failed
await app.get(NotificationsProcessor).worker.waitUntilReady();
const { HEARTBEAT_FILE } = validateEnv(process.env);
if (HEARTBEAT_FILE) startHeartbeat(HEARTBEAT_FILE);
logger.log('The worker waits for jobs', 'Worker');
