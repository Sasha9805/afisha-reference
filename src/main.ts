import { NestFactory } from '@nestjs/core';
import type { ConfigType } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { AppLogger } from './common/app-logger.js';
import { httpConfig } from './config/http.config.js';
import { logConfig } from './config/log.config.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  const log = app.get<ConfigType<typeof logConfig>>(logConfig.KEY);
  app.useLogger(new AppLogger({ json: log.json }));

  const http = app.get<ConfigType<typeof httpConfig>>(httpConfig.KEY);
  await app.listen(http.port, http.host);
}
await bootstrap();
