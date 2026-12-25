import type { ExecutionContext } from '@nestjs/common';
import { type ThrottlerModuleOptions, seconds } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthController } from './auth.controller.js';

const isLogin = (context: ExecutionContext) =>
  context.getHandler() === AuthController.prototype.login;

// guards run before pipes: this body is raw, the DTO has not touched it yet
function emailOf({ body }: Request): string {
  const { email } = (body ?? {}) as { email?: unknown };
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export const throttling: ThrottlerModuleOptions = {
  throttlers: [
    // every route, by the address of the client
    { name: 'default', ttl: seconds(60), limit: 300 },
    // guessing the password of one account
    {
      name: 'login',
      ttl: seconds(60),
      limit: 5,
      skipIf: (context) => !isLogin(context),
      getTracker: (request) => {
        const { ip } = request as Request;
        return `${ip} ${emailOf(request as Request)}`;
      },
    },
  ],
};
