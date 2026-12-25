import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './support/create-app.js';
import { createUser, type TestUser } from './support/users.js';

describe('Access (e2e)', () => {
  let app: INestApplication<App>;
  let ann: TestUser;
  let boris: TestUser;
  let vera: TestUser;
  let admin: TestUser;

  const as = (
    user: TestUser | null,
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    body?: object,
  ) => {
    const call = request(app.getHttpServer())[method](path);
    if (user) call.set('Authorization', user.bearer);
    return call.send(body);
  };

  beforeEach(async () => {
    app = await createTestApp();
    ann = await createUser(app, 'Ann', 'organizer');
    boris = await createUser(app, 'Boris', 'organizer');
    vera = await createUser(app, 'Vera');
    admin = await createUser(app, 'Admin', 'admin');
    await as(ann, 'post', '/events', {
      title: 'Secret party',
      description: 'Not for everybody yet',
      startsAt: '2099-02-01T18:00:00Z',
      capacity: 30,
    }).expect(201);
  });

  afterEach(async () => {
    await app.close();
  });

  it('only organizers and admins create events', async () => {
    const { body } = await as(vera, 'post', '/events', {}).expect(403);
    expect(body).toMatchObject({ errorCode: 'ROLE_NOT_ALLOWED' });
    await as(null, 'post', '/events', {}).expect(401);
  });

  it('a draft exists only for its organizer and admins', async () => {
    for (const user of [ann, admin]) {
      await as(user, 'get', '/events/1').expect(200);
      const { body } = await as(user, 'get', '/events').expect(200);
      expect(body.total).toBe(1);
    }
    for (const user of [null, vera, boris]) {
      await as(user, 'get', '/events/1').expect(404);
      await as(user, 'get', '/events/1/seats').expect(404);
      const { body } = await as(user, 'get', '/events?status=draft');
      expect(body).toMatchObject({ items: [], total: 0 });
    }
    await as(vera, 'post', '/events/1/registrations').expect(404);
    await as(boris, 'patch', '/events/1', { title: 'Mine' }).expect(404);
  });

  it('only the organizer or an admin changes a published event', async () => {
    await as(ann, 'post', '/events/1/publish').expect(200);
    const changes = [
      ['patch', '/events/1', { title: 'Mine now' }],
      ['patch', '/events/1/schedule', { startsAt: '2099-03-01T18:00:00Z' }],
      ['post', '/events/1/publish', undefined],
      ['delete', '/events/1', undefined],
    ] as const;
    for (const [method, path, body] of changes) {
      const answer = await as(boris, method, path, body).expect(403);
      expect(answer.body).toMatchObject({ errorCode: 'NOT_YOUR_EVENT' });
    }
    await as(ann, 'patch', '/events/1', { title: 'Party' }).expect(200);
    await as(admin, 'delete', '/events/1').expect(204);
  });

  it('only an admin gives roles', async () => {
    const path = `/users/${vera.id}/role`;
    await as(vera, 'patch', path, { role: 'admin' }).expect(403);
    const { body } = await as(admin, 'patch', path, { role: 'organizer' });
    expect(body).toMatchObject({ id: vera.id, role: 'organizer' });
  });
});
