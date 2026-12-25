import { readFileSync } from 'node:fs';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './support/create-app.js';
import { createUser } from './support/users.js';

interface Schema {
  type?: string;
  properties?: Record<string, Schema & { $ref?: string }>;
  required?: string[];
  items?: { $ref?: string };
}

// The file, not the running app: the tests are compiled without the plugin
// of @nestjs/swagger, so the document made here would be poorer
const { components } = JSON.parse(readFileSync('openapi.json', 'utf8')) as {
  components: { schemas: Record<string, Schema> };
};

// the answer has all promised fields and not one more, also inside
function expectSchema(name: string, value: object): void {
  const { properties = {}, required = [] } = components.schemas[name];
  const keys = Object.keys(value);
  expect(Object.keys(properties), name).toEqual(expect.arrayContaining(keys));
  expect(keys, name).toEqual(expect.arrayContaining(required));

  for (const [key, field] of Object.entries(properties)) {
    const inner = (value as Record<string, unknown>)[key];
    const nested = field.$ref ?? field.items?.$ref;
    if (!nested || !inner) continue;
    for (const item of [inner].flat()) {
      expectSchema(nested.split('/').at(-1)!, item as object);
    }
  }
}

describe('Contract (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('warns about an old route and keeps it working', async () => {
    const server = app.getHttpServer();
    const { id } = await createUser(app, 'Ann');
    const old = await request(server).get(`/users/${id}`).expect(200);
    expect(old.headers).toMatchObject({
      deprecation: '@1798156800',
      sunset: 'Thu, 01 Jul 2027 00:00:00 GMT',
      link: '</v2/users/{id}>; rel="successor-version"',
    });
    const fresh = await request(server).get(`/v2/users/${id}`).expect(200);
    expect(fresh.headers).not.toHaveProperty('deprecation');
    expect(fresh.body).toEqual({ id, name: 'Ann', eventsCount: 0 });
  });

  it('answers what openapi.json promises', async () => {
    const server = app.getHttpServer();
    const ann = await createUser(app, 'Ann', 'organizer');
    const auth = { Authorization: ann.bearer };
    const { body: event } = await request(server)
      .post('/events')
      .set(auth)
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        capacity: 2,
        internalNote: 'secret',
      })
      .expect(201);
    expectSchema('EventResponse', event);
    await request(server).post('/events/1/publish').set(auth).expect(200);

    for (const [path, schema] of [
      ['/events', 'EventPage'],
      ['/events/upcoming', 'EventList'],
      ['/events/1', 'EventResponse'],
      ['/events/1/seats', 'SeatsResponse'],
      ['/users/me', 'MeResponse'],
      ['/users/1', 'ProfileResponse'],
      ['/v2/users/1', 'ProfileV2Response'],
    ]) {
      const { body } = await request(server).get(path).set(auth).expect(200);
      expectSchema(schema, body);
    }

    const { body: registration } = await request(server)
      .post('/events/1/registrations')
      .set(auth)
      .expect(201);
    expectSchema('RegistrationResponse', registration);

    const { body: error } = await request(server).get('/events/99').expect(404);
    expectSchema('ErrorBody', error);
  });
});
