import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/app.setup.js';
import { cleanDatabase } from './clean-database.js';

// The whole application on an empty test database.
// createTestApp((builder) => builder.overrideProvider(…).useValue(…))
export async function createTestApp(
  override = (builder: TestingModuleBuilder) => builder,
): Promise<INestApplication<App>> {
  const module = await override(
    Test.createTestingModule({ imports: [AppModule] }),
  ).compile();
  const app = module.createNestApplication<
    NestExpressApplication & INestApplication<App>
  >();
  setupApp(app);
  await app.init();
  await cleanDatabase(app);
  return app;
}
