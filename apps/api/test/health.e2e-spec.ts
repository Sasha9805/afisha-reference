import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { createTestApp } from './support/create-app.js';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
  });
  afterEach(() => app.close());

  it('is ready when PostgreSQL and Redis answer', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200);
    expect(body).toMatchObject({
      status: 'ok',
      details: { database: { status: 'up' }, redis: { status: 'up' } },
    });
  });

  it('without the database it is alive, but not ready', async () => {
    vi.spyOn(app.get(DataSource), 'query').mockRejectedValue(new Error('gone'));
    const server = app.getHttpServer();
    await request(server).get('/health/ready').expect(503);
    const { body } = await request(server).get('/health').expect(200);
    expect(body).toMatchObject({ status: 'ok', commit: 'local' });
  });
});
