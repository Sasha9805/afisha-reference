import { Inject, Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { STARTED_AT } from './health.constants.js';

@Injectable()
export class HealthService {
  constructor(
    private readonly clock: Clock,
    @Inject(STARTED_AT) private readonly startedAt: Date,
  ) {}

  check() {
    const uptimeMs = this.clock.now().getTime() - this.startedAt.getTime();

    return {
      status: 'ok',
      startedAt: this.startedAt,
      uptime: Math.round(uptimeMs / 1000),
    };
  }
}
