import { Injectable } from '@nestjs/common';
import type { Namespace, Socket } from 'socket.io';
import { describeError } from '../common/describe-error.js';
import type { AuthUser } from './auth-user.js';
import { TokenService } from './token.service.js';

export type AuthSocket = Socket<
  Record<string, never>,
  Record<string, never>,
  Record<string, never>,
  { user: AuthUser }
>;

// AuthGuard for sockets: checks once, when the connection is opened
@Injectable()
export class SocketAuth {
  constructor(private readonly tokens: TokenService) {}

  protect(server: Namespace): void {
    server.use((socket, next) => {
      this.authenticate(socket).then(
        () => next(),
        (error: unknown) => {
          const { message, ...data } = describeError(error);
          // socket.io sends `message` and `data` to the client
          next(Object.assign(new Error(message), { data }));
        },
      );
    });
  }

  private async authenticate(socket: Socket): Promise<void> {
    const { token } = socket.handshake.auth as { token?: unknown };
    const { user, expiresAt } = await this.tokens.authenticate(
      typeof token === 'string' ? token : undefined,
    );
    socket.data.user = user;

    // nobody checks the token again while the connection is open,
    // so the connection must not live longer than the token
    const timer = setTimeout(
      () => socket.disconnect(),
      expiresAt.getTime() - Date.now(),
    );
    socket.once('disconnect', () => clearTimeout(timer));
  }
}
