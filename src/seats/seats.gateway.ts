import { NotFoundException, UseFilters } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { type AuthSocket, SocketAuth } from '../auth/socket-auth.js';
import { WsExceptionsFilter } from '../common/ws-exceptions.filter.js';
import { EventChanged } from '../events/event-changed.js';
import {
  RegistrationCancelled,
  RegistrationCreated,
} from '../registrations/registration.events.js';
import { RegistrationsService } from '../registrations/registrations.service.js';
import { WatchSeatsDto } from './dto/watch-seats.dto.js';

const room = (eventId: number) => `event:${eventId}`;
const userRoom = (userId: number) => `user:${userId}`;

@UseFilters(new WsExceptionsFilter())
@WebSocketGateway({ namespace: 'seats' })
export class SeatsGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer()
  private readonly server: Namespace;

  constructor(
    private readonly registrations: RegistrationsService,
    private readonly auth: SocketAuth,
  ) {}

  afterInit(server: Namespace) {
    this.auth.protect(server);
  }

  // all devices of one person are in one room
  async handleConnection(socket: AuthSocket) {
    await socket.join(userRoom(socket.data.user.id));
  }

  // the returned value is the answer to this message (acknowledgement)
  @SubscribeMessage('watch')
  async watch(
    @MessageBody() { eventId }: WatchSeatsDto,
    @ConnectedSocket() socket: Socket,
  ) {
    // without a viewer: a draft is «not found» for everybody here
    await this.registrations.seats(eventId);
    await socket.join(room(eventId));
    // read once more: something could change before we joined
    return this.seats(eventId);
  }

  @SubscribeMessage('unwatch')
  async unwatch(
    @MessageBody() { eventId }: WatchSeatsDto,
    @ConnectedSocket() socket: Socket,
  ) {
    await socket.leave(room(eventId));
    return { eventId };
  }

  @OnEvent(RegistrationCreated.event)
  @OnEvent(RegistrationCancelled.event)
  @OnEvent(EventChanged.event)
  async tellEveryone({ eventId }: { eventId: number }): Promise<void> {
    const watchers = this.server.to(room(eventId));
    try {
      watchers.emit('seats', await this.seats(eventId));
    } catch (error) {
      if (!(error instanceof NotFoundException)) throw error;
      // the event is deleted (or it is a draft, and nobody is in the room)
      watchers.emit('closed', { eventId });
      watchers.socketsLeave(room(eventId));
    }
  }

  // signed up on the phone, and the tablet knows
  @OnEvent(RegistrationCreated.event)
  @OnEvent(RegistrationCancelled.event)
  tellOwner(event: RegistrationCreated | RegistrationCancelled): void {
    this.server.to(userRoom(event.userId)).emit('my-registration', {
      eventId: event.eventId,
      registered: event instanceof RegistrationCreated,
    });
  }

  private async seats(eventId: number) {
    return { eventId, ...(await this.registrations.seats(eventId)) };
  }
}
