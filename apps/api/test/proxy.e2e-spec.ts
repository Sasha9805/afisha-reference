import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './support/create-app.js';

describe('Behind a proxy (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app.close());

  it('keeps a silent connection longer than the proxy does', async () => {
    const { headers } = await request(app.getHttpServer())
      .get('/health')
      .set('Connection', 'keep-alive')
      .expect(200);
    const seconds = Number(/timeout=(\d+)/.exec(headers['keep-alive'])?.[1]);
    expect(seconds).toBeGreaterThan(60);
  });
});
