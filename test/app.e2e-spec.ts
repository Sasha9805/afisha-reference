import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/health (GET)', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(response.body).toMatchObject({ status: 'ok' });
  });

  it('/events (POST) rejects an unknown field', async () => {
    const response = await request(app.getHttpServer())
      .post('/events')
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2027-02-01T18:00:00Z',
        capacity: 30,
        isAdmin: true,
      })
      .expect(400);

    expect(response.body).toMatchObject({
      message: ['property isAdmin should not exist'],
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
