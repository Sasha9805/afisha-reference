import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import { httpConfig } from '../config/http.config.js';
import { STARTED_AT } from './health.constants.js';

@Injectable()
export class HealthService {
  constructor(
    private readonly clock: Clock,
    @Inject(STARTED_AT) private readonly startedAt: Date,
    @Inject(httpConfig.KEY)
    private readonly http: ConfigType<typeof httpConfig>,
  ) {}

  check() {
    const uptimeMs = this.clock.now().getTime() - this.startedAt.getTime();
    return {
      status: 'ok',
      commit: this.http.commit,
      startedAt: this.startedAt,
      uptime: Math.round(uptimeMs / 1000),
    };
  }
}
