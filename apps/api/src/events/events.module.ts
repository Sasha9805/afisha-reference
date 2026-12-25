import { Module } from '@nestjs/common';
import { ConfigModule, type ConfigType } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from '../common/common.module.js';
import { uploadsConfig } from '../config/uploads.config.js';
import { UsersModule } from '../users/users.module.js';
import { CoversStorage } from './covers.storage.js';
import { DiskCoversStorage } from './disk-covers.storage.js';
import { Event } from './entities/event.entity.js';
import { eventsConfig } from './events.config.js';
import { EventsCache } from './events.cache.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';
import { S3CoversStorage } from './s3-covers.storage.js';

@Module({
  imports: [
    CommonModule,
    UsersModule,
    ConfigModule.forFeature(eventsConfig),
    TypeOrmModule.forFeature([Event]),
  ],
  controllers: [EventsController],
  providers: [
    EventsService,
    EventsCache,
    {
      provide: CoversStorage,
      inject: [uploadsConfig.KEY],
      useFactory: ({ bucket, coversDir }: ConfigType<typeof uploadsConfig>) =>
        bucket ? new S3CoversStorage(bucket) : new DiskCoversStorage(coversDir),
    },
  ],
  exports: [EventsService],
})
export class EventsModule {}
