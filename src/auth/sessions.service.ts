import { createHash, randomBytes } from 'node:crypto';
import {
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { isUUID } from 'class-validator';
import { LessThanOrEqual, Repository } from 'typeorm';
import { Clock } from '../common/clock.js';
import type { User } from '../users/entities/user.entity.js';
import { authConfig } from './auth.config.js';
import { Session } from './entities/session.entity.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// The refresh token is «<id of the session>.<random secret>».
// The database has only the hash of the secret
@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    @InjectRepository(Session)
    private readonly sessions: Repository<Session>,
    private readonly clock: Clock,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
  ) {}

  async open(user: User): Promise<string> {
    const secret = newSecret();
    const { id } = await this.sessions.save(
      this.sessions.create({
        user,
        tokenHash: sha256(secret),
        expiresAt: this.expiresAt(),
      }),
    );
    return `${id}.${secret}`;
  }

  // the old token dies, a new one is given
  async rotate(
    refreshToken: string,
  ): Promise<{ user: User; refreshToken: string }> {
    const { id, secret } = parse(refreshToken);
    const session = await this.sessions.findOne({
      where: { id },
      relations: { user: true },
    });
    if (!session || session.expiresAt <= this.clock.now()) throw ended();

    const next = newSecret();
    // check and change in one query: of two parallel requests one wins
    const { affected } = await this.sessions.update(
      { id, tokenHash: sha256(secret) },
      { tokenHash: sha256(next), expiresAt: this.expiresAt() },
    );
    if (!affected) {
      // the session is real, but the token is an old one: somebody has a copy.
      // Who is the thief is unknown, so nobody keeps the session
      await this.sessions.delete({ id });
      this.logger.warn(
        `An old refresh token was used: session ${id} of user ${session.user.id} is closed`,
      );
      throw ended();
    }
    return { user: session.user, refreshToken: `${id}.${next}` };
  }

  async close(refreshToken: string): Promise<void> {
    const { id, secret } = parse(refreshToken);
    await this.sessions.delete({ id, tokenHash: sha256(secret) });
  }

  async closeAll(userId: number): Promise<void> {
    await this.sessions.delete({ user: { id: userId } });
  }

  // sessions that nobody will continue; at night, when it is quiet
  @Cron('0 4 * * *', { timeZone: 'UTC' })
  async removeExpired(): Promise<void> {
    const { affected } = await this.sessions.delete({
      expiresAt: LessThanOrEqual(this.clock.now()),
    });
    this.logger.log(`Expired sessions deleted: ${affected}`);
  }

  private expiresAt(): Date {
    const days = this.config.refreshTokenTtlDays;
    return new Date(this.clock.now().getTime() + days * DAY_MS);
  }
}

const newSecret = () => randomBytes(32).toString('base64url');

// a fast hash is enough: the secret is random, there is nothing to guess
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');

function parse(refreshToken: string) {
  const [id, secret] = refreshToken.split('.');
  if (!isUUID(id) || !secret) throw ended();
  return { id, secret };
}

// one answer for every reason
const ended = () =>
  new UnauthorizedException('The session has ended, log in again', {
    errorCode: 'SESSION_ENDED',
  });
