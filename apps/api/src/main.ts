import { NestFactory } from '@nestjs/core';
import type { ConfigType } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { createLogger } from './common/app-logger.js';
import { limitShutdown } from './common/limit-shutdown.js';
import { httpConfig } from './config/http.config.js';

async function bootstrap() {
  // a teaching failure: ECS puts this variable into every task, tests and Docker Compose do not
  if (process.env.ECS_CONTAINER_METADATA_URI_V4) {
    throw new Error('a teaching failure: this version does not start in ECS');
  }
  // the logger is needed before DI exists: it must report a failed start too
  const logger = createLogger();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger,
  });
  setupApp(app);
  // SIGTERM (`docker stop`, a deploy) and Ctrl+C: finish the work, then stop
  app.enableShutdownHooks();
  limitShutdown(8000);

  const http = app.get<ConfigType<typeof httpConfig>>(httpConfig.KEY);
  await app.listen(http.port, http.host);
}
await bootstrap();
