import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { cleanDatabase } from './support/clean-database.js';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    await cleanDatabase(app);
    await request(app.getHttpServer())
      .post('/users')
      .send({ email: 'ann@example.com', name: 'Ann' })
      .expect(201);
  });

  it('/health (GET)', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(response.body).toMatchObject({ status: 'ok', database: 'up' });
  });

  it('/events (POST) rejects an unknown field', async () => {
    const response = await request(app.getHttpServer())
      .post('/events')
      .set('X-User-Id', '1')
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
        isAdmin: true,
      })
      .expect(400);

    expect(response.body).toMatchObject({
      errorCode: 'VALIDATION_FAILED',
      details: { isAdmin: ['property isAdmin should not exist'] },
    });
  });

  it('/events/:id (GET) answers 404 with an error code', async () => {
    const response = await request(app.getHttpServer())
      .get('/events/99')
      .set('X-Request-Id', 'test-1')
      .expect(404);

    expect(response.body).toMatchObject({
      statusCode: 404,
      errorCode: 'EVENT_NOT_FOUND',
      path: '/events/99',
      requestId: 'test-1',
    });
    expect(response.headers['x-request-id']).toBe('test-1');
  });

  it('/events does not show the internal note', async () => {
    const server = app.getHttpServer();
    const created = await request(server)
      .post('/events')
      .set('X-User-Id', '1')
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
        internalNote: 'the hall is not paid',
      })
      .expect(201);
    expect(created.body).not.toHaveProperty('internalNote');

    const list = await request(server).get('/events').expect(200);
    expect(list.body).toEqual({
      items: [created.body],
      count: 1,
      total: 1,
      page: 1,
      limit: 20,
    });
  });

  it('takes the limit from .env.test', async () => {
    const response = await request(app.getHttpServer())
      .post('/events')
      .set('X-User-Id', '1')
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 101,
      })
      .expect(422);

    expect(response.body).toMatchObject({
      message: 'Capacity must not be greater than 100',
    });
  });

  it('/events shows the organizer without the e-mail', async () => {
    const server = app.getHttpServer();
    const created = await request(server)
      .post('/events')
      .set('X-User-Id', '1')
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
      })
      .expect(201);
    expect(created.body).toMatchObject({ organizer: { id: 1, name: 'Ann' } });

    const one = await request(server).get('/events/1').expect(200);
    expect(one.body.organizer).toEqual({ id: 1, name: 'Ann' });
  });

  it('/events gives pages, filters and sorting', async () => {
    const server = app.getHttpServer();
    for (const [title, day] of [
      ['React night', '03'],
      ['100% TypeScript', '01'],
      ['Nest evening', '02'],
    ]) {
      await request(server)
        .post('/events')
        .set('X-User-Id', '1')
        .send({
          title,
          description: 'Talks and pizza',
          startsAt: `2099-02-${day}T18:00:00Z`,
          capacity: 30,
        })
        .expect(201);
    }
    const titles = async (query: string) => {
      const { body } = await request(server)
        .get(`/events?${query}`)
        .expect(200);
      const items = body.items as { title: string }[];
      return [items.map(({ title }) => title), body.total];
    };

    expect(await titles('limit=2')).toEqual([
      ['100% TypeScript', 'Nest evening'],
      3,
    ]);
    expect(await titles('limit=2&page=2')).toEqual([['React night'], 3]);
    expect(await titles('sort=-title&limit=1')).toEqual([['React night'], 3]);
    expect(await titles('q=0%25')).toEqual([['100% TypeScript'], 1]);
    expect(await titles('from=2099-02-03')).toEqual([['React night'], 1]);
    await request(server).get('/events?sort=password').expect(400);
  });

  afterEach(async () => {
    await app.close();
  });
});
