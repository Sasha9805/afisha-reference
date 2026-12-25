import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/app.setup.js';
import { cleanDatabase } from './clean-database.js';

// the whole application on an empty test database
export async function createTestApp(): Promise<INestApplication<App>> {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication<
    NestExpressApplication & INestApplication<App>
  >();
  setupApp(app);
  await app.init();
  await cleanDatabase(app);
  return app;
}
