import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { Event } from '../src/events/entities/event.entity.js';
import { createTestApp } from './support/create-app.js';
import { createUser, type TestUser } from './support/users.js';

describe('Cache of events (e2e)', () => {
  let app: INestApplication<App>;
  let ann: TestUser;

  beforeEach(async () => {
    app = await createTestApp();
    ann = await createUser(app, 'Ann', 'organizer');
    await request(app.getHttpServer())
      .post('/events')
      .set('Authorization', ann.bearer)
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 30,
        internalNote: 'Pay the hall in cash',
      })
      .expect(201);
  });

  afterEach(async () => {
    await app.close();
  });

  const list = (user?: TestUser) => {
    const get = request(app.getHttpServer()).get('/events').expect(200);
    return user ? get.set('Authorization', user.bearer) : get;
  };
  const publish = () =>
    request(app.getHttpServer())
      .post('/events/1/publish')
      .set('Authorization', ann.bearer)
      .expect(200);
  const events = () => app.get(DataSource).getRepository(Event);

  it('really keeps the answer, the same to the letter', async () => {
    await publish();
    await vi.waitFor(async () => expect((await list()).body.count).toBe(1));
    const first = await list();
    // past the API, so nobody tells the cache
    await events().update(1, { title: 'Changed by hand' });
    const second = await list();
    expect(second.text).toBe(first.text);
    expect(second.text).not.toMatch(/internalNote|deletedAt|@example/);
  });

  it('does not give a draft of the organizer to a guest', async () => {
    expect((await list(ann)).body.count).toBe(1);
    expect((await list()).body.count).toBe(0);
    expect((await list(ann)).body.count).toBe(1);
  });

  it('forgets the answers when an event changes', async () => {
    const title = async () => (await list()).body.items[0]?.title;
    const server = app.getHttpServer();
    expect(await title()).toBeUndefined();
    await publish();
    await vi.waitFor(async () => expect(await title()).toBe('RN meetup'));

    await request(server)
      .patch('/events/1')
      .set('Authorization', ann.bearer)
      .send({ title: 'Nest meetup' })
      .expect(200);
    await vi.waitFor(async () => expect(await title()).toBe('Nest meetup'));

    await request(server)
      .delete('/events/1')
      .set('Authorization', ann.bearer)
      .expect(204);
    await vi.waitFor(async () => expect(await title()).toBeUndefined());
  });
});
