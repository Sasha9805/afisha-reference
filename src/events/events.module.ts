import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommonModule } from '../common/common.module.js';
import type { Env } from '../config/env.js';
import { EVENTS_LIMITS, type EventsLimits } from './events.constants.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
  imports: [CommonModule],
  controllers: [EventsController],
  providers: [
    EventsService,
    {
      provide: EVENTS_LIMITS,
      useFactory: (config: ConfigService<Env, true>): EventsLimits => ({
        maxCapacity: config.get('EVENTS_MAX_CAPACITY', { infer: true }),
      }),
      inject: [ConfigService],
    },
  ],
})
export class EventsModule {}
