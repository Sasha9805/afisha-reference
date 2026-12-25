import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { EventsController } from '../events/events.controller.js';
import { httpContext } from '../../test/support/http-context.js';
import type { UserRole } from '../users/entities/user.entity.js';
import { RolesGuard } from './roles.guard.js';

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());
  const ask = (method: keyof EventsController, role?: UserRole) =>
    guard.canActivate(
      httpContext(EventsController, method, {
        user: role && { id: 1, role },
      }),
    );

  it.each(['organizer', 'admin'] as const)('lets %s create an event', (role) =>
    expect(ask('create', role)).toBe(true),
  );

  it.each(['user', undefined] as const)('refuses %s with a code', (role) => {
    expect(() => ask('create', role)).toThrow(ForbiddenException);
    expect(() => ask('create', role)).toThrow(
      expect.objectContaining({ errorCode: 'ROLE_NOT_ALLOWED' }),
    );
  });

  it('does not touch a route without @Roles', () => {
    expect(ask('findAll')).toBe(true);
  });
});
