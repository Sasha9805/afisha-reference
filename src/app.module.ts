import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { EventsModule } from './events/events.module.js';
import { TraceModule } from './trace/trace.module.js';

@Module({
  imports: [HealthModule, EventsModule, TraceModule],
})
export class AppModule {}
