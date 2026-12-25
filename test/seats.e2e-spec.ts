import type { INestApplication } from '@nestjs/common';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './support/create-app.js';
import { createUser, type TestUser } from './support/users.js';

describe('Seats (e2e)', () => {
  let app: INestApplication<App>;
  let ann: TestUser;
  let vera: TestUser;
  let sockets: Socket[] = [];

  beforeEach(async () => {
    app = await createTestApp();
    // supertest works without a port, a socket does not; 0 is any free one
    await app.listen(0, '127.0.0.1');
    ann = await createUser(app, 'Ann', 'organizer');
    vera = await createUser(app, 'Vera');
    await request(app.getHttpServer())
      .post('/events')
      .set('Authorization', ann.bearer)
      .send({
        title: 'RN meetup',
        description: 'Talks and pizza',
        startsAt: '2099-02-01T18:00:00Z',
        capacity: 2,
      })
      .expect(201);
  });

  afterEach(async () => {
    for (const socket of sockets) socket.disconnect();
    sockets = [];
    await app.close();
  });

  const connect = () => {
    const { port } = app.getHttpServer().address() as AddressInfo;
    const socket = io(`http://127.0.0.1:${port}/seats`, {
      transports: ['websocket'],
    });
    sockets.push(socket);
    return socket;
  };
  const watch = (socket: Socket, eventId: unknown) =>
    socket.timeout(2000).emitWithAck('watch', { eventId });
  const as = (user: TestUser) => ({
    post: (path: string) =>
      request(app.getHttpServer()).post(path).set('Authorization', user.bearer),
    delete: (path: string) =>
      request(app.getHttpServer())
        .delete(path)
        .set('Authorization', user.bearer),
  });

  it('tells everyone who watches the event', async () => {
    await as(ann).post('/events/1/publish').expect(200);
    const [first, second, other] = [connect(), connect(), connect()];
    const seen = { first: vi.fn(), second: vi.fn(), other: vi.fn() };
    first.on('seats', seen.first);
    second.on('seats', seen.second);
    other.on('seats', seen.other);

    const free = { eventId: 1, capacity: 2, taken: 0, free: 2 };
    expect(await watch(first, 1)).toEqual(free);
    expect(await watch(second, 1)).toEqual(free);
    await vi.waitFor(() => expect(other.connected).toBe(true));

    await as(vera).post('/events/1/registrations').expect(201);
    const taken = { eventId: 1, capacity: 2, taken: 1, free: 1 };
    await vi.waitFor(() => {
      expect(seen.first).toHaveBeenLastCalledWith(taken);
      expect(seen.second).toHaveBeenLastCalledWith(taken);
    });

    await as(vera).delete('/events/1/registrations').expect(204);
    await vi.waitFor(() => expect(seen.first).toHaveBeenLastCalledWith(free));
    expect(seen.other).not.toHaveBeenCalled(); // did not ask to watch
  });

  it('refuses a draft and a wrong message with a code', async () => {
    const socket = connect();
    expect(await watch(socket, 1)).toEqual({
      error: {
        statusCode: 404,
        errorCode: 'EVENT_NOT_FOUND',
        message: 'Event 1 not found',
      },
    });
    expect(await watch(socket, 'abc')).toMatchObject({
      error: { statusCode: 400, errorCode: 'VALIDATION_FAILED' },
    });
  });

  it('says that the event is deleted', async () => {
    await as(ann).post('/events/1/publish').expect(200);
    const socket = connect();
    const closed = vi.fn();
    socket.on('closed', closed);
    await watch(socket, 1);
    await as(ann).delete('/events/1').expect(204);
    await vi.waitFor(() => expect(closed).toHaveBeenCalledWith({ eventId: 1 }));
  });
});
