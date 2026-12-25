import type { AddressInfo, Server } from 'node:net';
import { type INestApplication, NotFoundException } from '@nestjs/common';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import type { Namespace } from 'socket.io';
import { io, type Socket } from 'socket.io-client';
import { SocketAuth } from '../auth/socket-auth.js';
import { EventChanged } from '../events/event-changed.js';
import { RegistrationsService } from '../registrations/registrations.service.js';
import { SeatsGateway } from './seats.gateway.js';

// A slice, as with a controller: real sockets, a fake service
describe('SeatsGateway', () => {
  let app: INestApplication;
  let client: Socket;
  const registrations = { seats: vi.fn() };
  // instead of the token: everybody is Vera
  const auth = {
    protect: (server: Namespace) =>
      server.use((socket, next) => {
        socket.data.user = { id: 7, role: 'user' };
        next();
      }),
  };

  beforeEach(async () => {
    registrations.seats.mockReset().mockResolvedValue({ free: 2 });
    const module = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot()],
      providers: [
        SeatsGateway,
        { provide: RegistrationsService, useValue: registrations },
        { provide: SocketAuth, useValue: auth },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.listen(0, '127.0.0.1');
    const { port } = (app.getHttpServer() as Server).address() as AddressInfo;
    client = io(`http://127.0.0.1:${port}/seats`, {
      transports: ['websocket'],
    });
  });

  afterEach(async () => {
    client.disconnect();
    await app.close();
  });

  const next = (name: string) =>
    new Promise((resolve) => client.once(name, resolve));

  it('answers with the seats and then tells about changes', async () => {
    expect(await client.emitWithAck('watch', { eventId: 1 })).toEqual({
      eventId: 1,
      free: 2,
    });
    registrations.seats.mockResolvedValue({ free: 1 });
    const told = next('seats');
    app.get(EventEmitter2).emit(EventChanged.event, new EventChanged(1));
    expect(await told).toEqual({ eventId: 1, free: 1 });
  });

  it('says goodbye when the event is gone', async () => {
    await client.emitWithAck('watch', { eventId: 1 });
    registrations.seats.mockRejectedValue(new NotFoundException());
    const told = next('closed');
    app.get(EventEmitter2).emit(EventChanged.event, new EventChanged(1));
    expect(await told).toEqual({ eventId: 1 });
  });
});
