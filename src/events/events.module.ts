import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../common/common.module.js';
import { UsersModule } from '../users/users.module.js';
import { CoversStorage } from './covers.storage.js';
import { Event } from './entities/event.entity.js';
import { eventsConfig } from './events.config.js';
import { EventsCache } from './events.cache.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
  imports: [
    CommonModule,
    UsersModule,
    ConfigModule.forFeature(eventsConfig),
    TypeOrmModule.forFeature([Event]),
  ],
  controllers: [EventsController],
  providers: [EventsService, EventsCache, CoversStorage],
  exports: [EventsService],
})
export class EventsModule {}
