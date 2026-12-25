import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Redis } from 'ioredis';
import { redisConfig } from '../config/redis.config.js';

@Injectable()
export class RedisIndicator implements OnApplicationShutdown {
  private readonly logger = new Logger(RedisIndicator.name);
  private readonly client: Redis;

  constructor(
    @Inject(redisConfig.KEY) redis: ConfigType<typeof redisConfig>,
    private readonly indicator: HealthIndicatorService,
  ) {
    this.client = new Redis({
      ...redis,
      lazyConnect: true, // connects at the first check
      enableOfflineQueue: false, // no connection: an error now, not a wait
      commandTimeout: 1000, // connected, but silent
    });
    this.client.on('error', ({ message }) => this.logger.warn(message));
  }

  // Without Redis there is no cache and letters wait, but the API answers.
  // So it is `degraded` (200), not `down` (503)
  async check(key: string) {
    const check = this.indicator.check(key);
    try {
      if (this.client.status === 'wait') await this.client.connect();
      await this.client.ping();
      return check.up();
    } catch (error) {
      return check.degraded({ message: (error as Error).message });
    }
  }

  onApplicationShutdown(): void {
    this.client.disconnect();
  }
}
