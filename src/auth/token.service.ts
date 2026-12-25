import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { JwtService, TokenExpiredError } from '@nestjs/jwt';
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

  // the same rules and the same codes for HTTP and for WebSocket
  async authenticate(
    token: string | undefined,
  ): Promise<{ user: AuthUser; expiresAt: Date }> {
    if (!token) {
      throw new UnauthorizedException('Log in first', {
        errorCode: 'TOKEN_MISSING',
      });
    }
    try {
      const payload = await this.jwt.verifyAsync<
        AccessPayload & { exp: number }
      >(token);
      return {
        user: { id: payload.sub, role: payload.role },
        expiresAt: new Date(payload.exp * 1000),
      };
    } catch (error) {
      // the mobile app must tell «refresh the token» from «log in again»
      const expired = error instanceof TokenExpiredError;
      throw new UnauthorizedException(
        expired ? 'The token has expired' : 'The token is not valid',
        { errorCode: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID' },
      );
    }
  }
}
