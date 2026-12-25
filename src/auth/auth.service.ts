import { Injectable } from '@nestjs/common';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { PasswordService } from './password.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
  ) {}

  async register({ email, name, password }: RegisterDto): Promise<User> {
    const passwordHash = await this.passwords.hash(password);
    return this.users.create({ email, name, passwordHash });
  }
}
