import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { TerminusModule } from '@nestjs/terminus';
import { Clock } from '../common/clock.js';
import { CommonModule } from '../common/common.module.js';
import { httpConfig } from '../config/http.config.js';
import { STARTED_AT } from './health.constants.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';
import { RedisIndicator } from './redis.indicator.js';

@Module({
  imports: [
    CommonModule,
    TerminusModule.forRootAsync({
      inject: [httpConfig.KEY],
      useFactory: (http: ConfigType<typeof httpConfig> | null) => ({
        gracefulShutdownTimeoutMs: http?.shutdownDelayMs,
      }),
    }),
  ],
  controllers: [HealthController],
  providers: [
    HealthService,
    RedisIndicator,
    {
      provide: STARTED_AT,
      useFactory: (clock: Clock) => clock.now(),
      inject: [Clock],
    },
  ],
})
export class HealthModule {}
