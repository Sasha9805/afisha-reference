import type { AuthUser } from '../auth/auth-user.js';
import type { Event } from './entities/event.entity.js';

// the rules in one place; `user` is undefined for a guest.
// The event must be loaded together with its organizer
export function canManage(event: Event, user?: AuthUser): boolean {
  if (!user) return false;
  return user.role === 'admin' || event.organizer.id === user.id;
}

export function canSee(event: Event, user?: AuthUser): boolean {
  return event.status !== 'draft' || canManage(event, user);
}
