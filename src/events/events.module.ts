import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommonModule } from '../common/common.module.js';
import { eventsConfig } from './events.config.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
  imports: [CommonModule, ConfigModule.forFeature(eventsConfig)],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
