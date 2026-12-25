import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Clock } from '../common/clock.js';
import { STARTED_AT } from './health.constants.js';

@Injectable()
export class HealthService {
  constructor(
    private readonly clock: Clock,
    @Inject(STARTED_AT) private readonly startedAt: Date,
    private readonly dataSource: DataSource,
  ) {}

  async check() {
    const uptimeMs = this.clock.now().getTime() - this.startedAt.getTime();

    return {
      status: 'ok',
      startedAt: this.startedAt,
      uptime: Math.round(uptimeMs / 1000),
      database: await this.databaseStatus(),
    };
  }

  private async databaseStatus(): Promise<'up' | 'down'> {
    try {
      await this.dataSource.query('SELECT 1');
      return 'up';
    } catch {
      return 'down';
    }
  }
}
