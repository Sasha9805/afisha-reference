import { IsIn } from 'class-validator';
import { USER_ROLES, type UserRole } from '../entities/user.entity.js';

export class UpdateRoleDto {
  @IsIn(USER_ROLES)
  role: UserRole;
}
