import type { INestApplication } from '@nestjs/common';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { RegistrationsService } from '../src/registrations/registrations.service.js';
import { saveEvent } from './support/builders.js';
import { createTestApp } from './support/create-app.js';
import { graphql } from './support/graphql.js';
import { createUser, type TestUser } from './support/users.js';

describe('GraphQL (e2e)', () => {
  let app: INestApplication<App>;
  let ann: TestUser;

  beforeEach(async () => {
    app = await createTestApp();
    ann = await createUser(app, 'Ann', 'organizer');
    const organizer = { id: ann.id } as never;
    await saveEvent(app.get(DataSource), { organizer });
    await saveEvent(app.get(DataSource), {
      title: 'Secret party',
      status: 'draft',
      organizer,
    });
  });
  afterEach(() => app.close());

  it('gives only the asked fields', async () => {
    const { data } = await graphql(
      app,
      '{ events { total items { id title organizer { name } } } }',
    );
    expect(data.events).toEqual({
      total: 1,
      items: [{ id: '1', title: 'RN meetup', organizer: { name: 'Ann' } }],
    });
  });

  it('keeps the rules of REST: a draft is for its organizer', async () => {
    const query = '{ event(id: 2) { title } }';
    const guest = await graphql(app, query);
    expect(guest.data).toEqual({ event: null });
    expect(guest.errors?.[0].extensions.code).toBe('EVENT_NOT_FOUND');
    const { data } = await graphql(app, query, ann.bearer);
    expect(data.event.title).toBe('Secret party');
  });

  it('explains mistakes with the same codes', async () => {
    const wrong = await graphql(app, '{ events(limit: 5000) { total } }');
    expect(wrong.errors?.[0].extensions).toMatchObject({
      code: 'VALIDATION_FAILED',
      statusCode: 400,
      details: { limit: ['limit must not be greater than 100'] },
    });
    const token = await graphql(app, '{ events { total } }', 'Bearer broken');
    expect(token.errors?.[0].extensions.code).toBe('TOKEN_INVALID');
  });

  it('signs up, and only a logged-in person', async () => {
    const query =
      'mutation { register(eventId: 1) { id event { seats { taken free } } } }';
    const guest = await graphql(app, query);
    expect(guest.errors?.[0].extensions.code).toBe('TOKEN_MISSING');
    const { data } = await graphql(app, query, ann.bearer);
    expect(data.register.event.seats).toEqual({ taken: 1, free: 29 });
    const again = await graphql(app, query, ann.bearer);
    expect(again.data).toEqual({ register: null });
    expect(again.errors?.[0].extensions.code).toBe('ALREADY_REGISTERED');
  });

  it('counts the seats after each change of one request', async () => {
    const { data } = await graphql(
      app,
      `
        mutation {
          register(eventId: 1) {
            event {
              seats {
                taken
              }
            }
          }
          cancelRegistration(eventId: 1) {
            seats {
              taken
            }
          }
        }
      `,
      ann.bearer,
    );
    expect(data.register.event.seats.taken).toBe(1);
    expect(data.cancelRegistration.seats.taken).toBe(0);
  });

  it('counts the seats of all events with one query', async () => {
    const dataSource = app.get(DataSource);
    for (let i = 0; i < 10; i++) await saveEvent(dataSource);
    const countTaken = vi.spyOn(app.get(RegistrationsService), 'countTaken');
    const { data } = await graphql(
      app,
      '{ events { items { seats { free } } } }',
    );
    expect(data.events.items).toHaveLength(11);
    expect(countTaken).toHaveBeenCalledOnce();
  });
});
