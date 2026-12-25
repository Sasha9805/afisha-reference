import { Injectable, UnauthorizedException } from '@nestjs/common';
import { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { PasswordService } from './password.service.js';
import { SessionsService } from './sessions.service.js';
import { TokenService } from './token.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    private readonly sessions: SessionsService,
  ) {}

  async register({ email, name, password }: RegisterDto): Promise<User> {
    const passwordHash = await this.passwords.hash(password);
    return this.users.create({ email, name, passwordHash });
  }

  async login({ email, password }: LoginDto) {
    const user = await this.users.findForLogin(email);
    // verify() is called for an unknown e-mail too, see PasswordService
    const matches = await this.passwords.verify(user?.passwordHash, password);
    if (!user || !matches) {
      // one answer for both cases: do not tell which e-mails exist
      throw new UnauthorizedException('Wrong e-mail or password', {
        errorCode: 'WRONG_CREDENTIALS',
      });
    }
    const refreshToken = await this.sessions.open(user);
    return { ...(await this.tokens.issueAccess(user)), refreshToken };
  }

  async refresh(oldToken: string) {
    // the user is read again, so a new role gets into the new token
    const { user, refreshToken } = await this.sessions.rotate(oldToken);
    return { ...(await this.tokens.issueAccess(user)), refreshToken };
  }

  logout(refreshToken: string): Promise<void> {
    return this.sessions.close(refreshToken);
  }

  logoutEverywhere(userId: number): Promise<void> {
    return this.sessions.closeAll(userId);
  }
}
