import { Module } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { CommonModule } from '../common/common.module.js';
import { STARTED_AT } from './health.constants.js';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

@Module({
  imports: [CommonModule],
  controllers: [HealthController],
  providers: [
    HealthService,
    {
      provide: STARTED_AT,
      useFactory: (clock: Clock) => clock.now(),
      inject: [Clock],
    },
  ],
})
export class HealthModule {}
