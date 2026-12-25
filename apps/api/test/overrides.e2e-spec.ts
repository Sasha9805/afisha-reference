import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { RateLimitGuard } from '../src/auth/rate-limit.guard.js';
import { Clock } from '../src/common/clock.js';
import { type Letter, Mailer } from '../src/notifications/mailer.js';
import { saveEvent } from './support/builders.js';
import { createTestApp } from './support/create-app.js';
import { createUser, type TestUser } from './support/users.js';

// The whole application, and one part of it is ours
describe('With replaced parts (e2e)', () => {
  let app: INestApplication<App>;
  let vera: TestUser;
  let now = new Date('2098-12-01T10:00:00Z');
  const send = vi.fn<(letter: Letter) => Promise<void>>();

  beforeEach(async () => {
    send.mockReset().mockResolvedValue();
    app = await createTestApp((builder) =>
      builder
        .overrideProvider(Mailer)
        .useValue({ send })
        .overrideProvider(Clock)
        .useValue({ now: () => now })
        .overrideProvider(RateLimitGuard)
        .useValue({ canActivate: () => true }),
    );
    vera = await createUser(app, 'Vera');
  });
  afterEach(() => app.close());

  const register = (eventId: number) =>
    request(app.getHttpServer())
      .post(`/events/${eventId}/registrations`)
      .set('Authorization', vera.bearer);

  it('sends one letter through the real queue', async () => {
    await saveEvent(app.get(DataSource), { title: 'RN meetup' });
    await register(1).expect(201);
    await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
    expect(send.mock.lastCall?.[0]).toMatchObject({
      to: 'vera@example.com',
      subject: 'You are on the list: RN meetup',
    });
  });

  it('closes the sign-up at the minute of the start', async () => {
    const startsAt = new Date('2099-02-01T18:00:00Z');
    await saveEvent(app.get(DataSource), { startsAt });
    now = startsAt;
    const { body } = await register(1).expect(409);
    expect(body.errorCode).toBe('EVENT_CLOSED');
  });

  it('has no limit of requests here', async () => {
    const wrong = { email: 'vera@example.com', password: 'wrong password' };
    for (let i = 0; i < 7; i++) {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send(wrong)
        .expect(401);
    }
  });
});
