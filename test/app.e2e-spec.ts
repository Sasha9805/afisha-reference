import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { Event } from './../src/events/entities/event.entity.js';
import { Mailer } from '../src/notifications/mailer.js';
import { RemindersTask } from '../src/notifications/reminders.task.js';
import { Registration } from '../src/registrations/entities/registration.entity.js';
import { createTestApp } from './support/create-app.js';
import { createUser, type TestUser } from './support/users.js';

describe('App (e2e)', () => {
  let app: INestApplication<App>;
  let ann: TestUser;

  beforeEach(async () => {
    app = await createTestApp();
    ann = await createUser(app, 'Ann', 'organizer');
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
      .set('Authorization', ann.bearer)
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
      .set('Authorization', ann.bearer)
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
        internalNote: 'the hall is not paid',
      })
      .expect(201);
    expect(created.body).not.toHaveProperty('internalNote');

    const list = await request(server)
      .get('/events')
      .set('Authorization', ann.bearer)
      .expect(200);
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
      .set('Authorization', ann.bearer)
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
      .set('Authorization', ann.bearer)
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
      })
      .expect(201);
    expect(created.body).toMatchObject({ organizer: { id: 1, name: 'Ann' } });

    const one = await request(server)
      .get('/events/1')
      .set('Authorization', ann.bearer)
      .expect(200);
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
        .set('Authorization', ann.bearer)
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
        .set('Authorization', ann.bearer)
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

  it('/events/:id (DELETE) hides the event but keeps the row', async () => {
    const server = app.getHttpServer();
    await request(server)
      .post('/events')
      .set('Authorization', ann.bearer)
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
      })
      .expect(201);
    await request(server)
      .delete('/events/1')
      .set('Authorization', ann.bearer)
      .expect(204);
    await request(server)
      .delete('/events/1')
      .set('Authorization', ann.bearer)
      .expect(404);
    await request(server).get('/events/1').expect(404);
    const list = await request(server)
      .get('/events')
      .set('Authorization', ann.bearer)
      .expect(200);
    expect(list.body).toMatchObject({ items: [], total: 0 });

    const repository = app.get(DataSource).getRepository(Event);
    expect(await repository.count({ withDeleted: true })).toBe(1);
  });

  describe('registrations', () => {
    const PEOPLE = 5;
    let people: TestUser[];

    beforeEach(async () => {
      const server = app.getHttpServer();
      people = [ann];
      for (let i = 2; i <= PEOPLE; i++) {
        people.push(await createUser(app, `Guest-${i}`));
      }
      await request(server)
        .post('/events')
        .set('Authorization', ann.bearer)
        .send({
          title: 'One seat only',
          description: 'A private lesson',
          startsAt: '2099-02-01T18:00:00Z',
          capacity: 1,
        })
        .expect(201);
    });

    const register = (user: TestUser) =>
      request(app.getHttpServer())
        .post('/events/1/registrations')
        .set('Authorization', user.bearer);

    it('gives the last seat to one person only', async () => {
      const server = app.getHttpServer();
      await request(server)
        .post('/events/1/publish')
        .set('Authorization', ann.bearer)
        .expect(200);

      // open several connections first, otherwise there is no race to test
      await Promise.all(
        Array.from({ length: PEOPLE }, () =>
          request(server).get('/events/1/seats'),
        ),
      );

      const answers = await Promise.all(people.map(register));
      const count = (code: number) =>
        answers.filter(({ status }) => status === code).length;
      expect([count(201), count(409)]).toEqual([1, PEOPLE - 1]);

      const { body } = await request(server).get('/events/1/seats').expect(200);
      expect(body).toEqual({ capacity: 1, taken: 1, free: 0 });
    });

    it('sends a letter to the guest', async () => {
      const send = vi.spyOn(app.get(Mailer), 'send');
      await request(app.getHttpServer())
        .post('/events/1/publish')
        .set('Authorization', ann.bearer)
        .expect(200);
      await register(people[1]).expect(201);
      // the letter goes after the answer, so the test waits for it
      await vi.waitFor(() => expect(send).toHaveBeenCalled());
      expect(send).toHaveBeenCalledExactlyOnceWith({
        key: 'registration-created-1',
        to: 'guest-2@example.com',
        subject: 'You are on the list: One seat only',
        text: expect.stringContaining('Hello, Guest-2!'),
      });
    });

    it('sends the letter again if the mail server was down', async () => {
      const send = vi
        .spyOn(app.get(Mailer), 'send')
        .mockRejectedValueOnce(new Error('connection refused'));
      await request(app.getHttpServer())
        .post('/events/1/publish')
        .set('Authorization', ann.bearer)
        .expect(200);
      await register(people[1]).expect(201); // the guest sees no error
      // the first pause is one second
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2), 3000);
      expect(send.mock.calls[0]).toEqual(send.mock.calls[1]);
    });

    it('reminds a day before, once for each date', async () => {
      const send = vi.spyOn(app.get(Mailer), 'send');
      const source = app.get(DataSource);
      const moveTo = (hours: number) =>
        source.getRepository(Event).update(1, {
          startsAt: new Date(Date.now() + hours * 60 * 60 * 1000),
        });
      const reminders = () =>
        send.mock.calls.filter(([{ key }]) => key.startsWith('event-reminder'));
      const task = app.get(RemindersTask);

      await request(app.getHttpServer())
        .post('/events/1/publish')
        .set('Authorization', ann.bearer)
        .expect(200);
      await register(people[1]).expect(201);
      await source
        .getRepository(Registration)
        .update(1, { createdAt: new Date(0) });

      await moveTo(48);
      await task.remind(); // too early
      await moveTo(20);
      await Promise.all([task.remind(), task.remind()]); // two copies of the app
      await vi.waitFor(() => expect(reminders()).toHaveLength(1));
      await task.remind();
      await moveTo(22);
      await task.remind();
      await vi.waitFor(() => expect(reminders()).toHaveLength(2));
    });

    it('explains a refusal with a code', async () => {
      const server = app.getHttpServer();
      const draft = await register(ann).expect(409);
      expect(draft.body).toMatchObject({ errorCode: 'EVENT_CLOSED' });

      await request(server)
        .patch('/events/1')
        .set('Authorization', ann.bearer)
        .send({ capacity: 2 })
        .expect(200);
      await request(server)
        .post('/events/1/publish')
        .set('Authorization', ann.bearer)
        .expect(200);
      await register(ann).expect(201);
      const twice = await register(ann).expect(409);
      expect(twice.body).toMatchObject({ errorCode: 'ALREADY_REGISTERED' });

      await request(server)
        .delete('/events/1')
        .set('Authorization', ann.bearer)
        .expect(204);
      const deleted = await register(people[1]).expect(404);
      expect(deleted.body).toMatchObject({ errorCode: 'EVENT_NOT_FOUND' });
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
