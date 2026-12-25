import type { UserRole } from '../users/entities/user.entity.js';

// who sends the request; everything we know about them from the token
export interface AuthUser {
  id: number;
  role: UserRole;
}
