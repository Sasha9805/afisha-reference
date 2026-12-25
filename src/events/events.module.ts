import { Module } from '@nestjs/common';
import { CommonModule } from '../common/common.module.js';
import { EVENTS_LIMITS, type EventsLimits } from './events.constants.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

const limits: EventsLimits = { maxCapacity: 500 };

@Module({
  imports: [CommonModule],
  controllers: [EventsController],
  providers: [EventsService, { provide: EVENTS_LIMITS, useValue: limits }],
})
export class EventsModule {}
