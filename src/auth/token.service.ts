import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AuthUser } from './auth-user.js';
import { authConfig } from './auth.config.js';

// anybody who holds the token can read this: no e-mail, no secrets
interface AccessPayload {
  sub: number;
  role: AuthUser['role'];
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
  ) {}

  async issueAccess({ id, role }: AuthUser) {
    const payload: AccessPayload = { sub: id, role };
    return {
      accessToken: await this.jwt.signAsync(payload),
      expiresIn: this.config.accessTokenTtl,
    };
  }

  // throws if the signature is wrong or the time is over
  async verifyAccess(token: string): Promise<AuthUser> {
    const { sub, role } = await this.jwt.verifyAsync<AccessPayload>(token);
    return { id: sub, role };
  }
}
