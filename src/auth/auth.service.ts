import { Injectable, UnauthorizedException } from '@nestjs/common';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
  ) {}

  async register({ email, name, password }: RegisterDto): Promise<User> {
    const passwordHash = await this.passwords.hash(password);
    return this.users.create({ email, name, passwordHash });
  }

  async login({ email, password }: LoginDto) {
    const user = await this.users.findForLogin(email);
    if (!user || !(await this.passwords.verify(user.passwordHash, password))) {
      // one answer for both cases: do not tell which e-mails exist
      throw new UnauthorizedException('Wrong e-mail or password', {
        errorCode: 'WRONG_CREDENTIALS',
      });
    }
    return this.tokens.issueAccess(user);
  }
}
