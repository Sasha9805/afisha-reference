import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/public.decorator.js';
import { HealthService } from './health.service.js';
import { RedisIndicator } from './redis.indicator.js';

@ApiExcludeController() // for our servers, not for the app
@Public()
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(
    private readonly healthService: HealthService,
    private readonly checks: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
    private readonly redis: RedisIndicator,
  ) {}

  // «Is the process alive?» Nobody else is asked: a restart of this process
  // does not repair the database
  @Get()
  live() {
    return this.healthService.check();
  }

  // «May I send people here?»
  @HealthCheck() // Cache-Control: no-store
  @Get('ready')
  ready() {
    return this.checks.check([
      () => this.database.pingCheck('database', { timeout: 1000 }),
      () => this.redis.check('redis'),
    ]);
  }
}
