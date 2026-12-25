import { Reflector } from '@nestjs/core';
import type { UserRole } from '../users/entities/user.entity.js';

// @Roles(['organizer', 'admin']): one of these is enough
export const Roles = Reflector.createDecorator<UserRole[]>();
