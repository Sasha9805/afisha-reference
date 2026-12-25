import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { AppLogger } from './common/app-logger.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new AppLogger({ json: process.env.LOG_FORMAT === 'json' }),
  });
  await app.listen(process.env.PORT ?? 3000, '127.0.0.1');
}
await bootstrap();
