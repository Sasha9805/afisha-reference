import { NestFactory } from '@nestjs/core';
import type { ConfigType } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { AppLogger } from './common/app-logger.js';
import { httpConfig } from './config/http.config.js';

async function bootstrap() {
  // the logger is needed before DI exists: it must report a failed start too
  const logger = new AppLogger({ json: process.env.LOG_FORMAT === 'json' });
  const app = await NestFactory.create(AppModule, { logger });
  setupApp(app);

  const http = app.get<ConfigType<typeof httpConfig>>(httpConfig.KEY);
  await app.listen(http.port, http.host);
}
await bootstrap();
