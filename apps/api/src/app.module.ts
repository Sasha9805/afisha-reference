import {
  ClassSerializerInterceptor,
  MiddlewareConsumer,
  Module,
  NestModule,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import type { ConfigType } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { CacheModule } from '@nestjs/cache-manager';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RateLimitGuard } from './auth/rate-limit.guard.js';
import { throttling } from './auth/throttling.js';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { LoggingInterceptor } from './common/logging.interceptor.js';
import { redisCacheStore } from './common/redis-cache-store.js';
import { RequestIdMiddleware } from './common/request-id.middleware.js';
import { TimeoutInterceptor } from './common/timeout.interceptor.js';
import { VALIDATION } from './common/validation.js';
import { dbConfig } from './config/db.config.js';
import { validateEnv } from './config/env.js';
import { httpConfig } from './config/http.config.js';
import { mailConfig } from './config/mail.config.js';
import { notifierConfig } from './config/notifier.config.js';
import { redisConfig } from './config/redis.config.js';
import { scheduleConfig } from './config/schedule.config.js';
import { uploadsConfig } from './config/uploads.config.js';
import { GqlModule } from './graphql/graphql.module.js';
import { HealthModule } from './health/health.module.js';
import { EventsModule } from './events/events.module.js';
import { UsersModule } from './users/users.module.js';
import { RegistrationsModule } from './registrations/registrations.module.js';
import { SeatsModule } from './seats/seats.module.js';
import { AuthModule } from './auth/auth.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: process.env.NODE_ENV === 'test' ? '.env.test' : '.env',
      load: [
        httpConfig,
        dbConfig,
        redisConfig,
        mailConfig,
        notifierConfig,
        scheduleConfig,
        uploadsConfig,
      ],
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [dbConfig.KEY],
      useFactory: (db: ConfigType<typeof dbConfig>) => ({
        type: 'postgres',
        ...db,
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    ThrottlerModule.forRoot(throttling),
    EventEmitterModule.forRoot(),
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [redisConfig.KEY],
      useFactory: ({
        host,
        port,
        db,
        tls,
      }: ConfigType<typeof redisConfig>) => ({
        ttl: 60_000,
        stores: [
          // two `s`: with TLS
          redisCacheStore(
            `${tls ? 'rediss' : 'redis'}://${host}:${port}/${db}`,
          ),
        ],
      }),
    }),
    ScheduleModule.forRootAsync({
      inject: [scheduleConfig.KEY],
      useFactory: (schedule: ConfigType<typeof scheduleConfig>) => schedule,
    }),
    BullModule.forRootAsync({
      inject: [redisConfig.KEY],
      useFactory: (redis: ConfigType<typeof redisConfig>) => ({
        connection: redis,
      }),
      // the workers do not start by themselves: see NotificationsModule
      extraOptions: { manualRegistration: true },
    }),
    NotificationsModule.forRootAsync({
      inject: [mailConfig.KEY],
      useFactory: (mail: ConfigType<typeof mailConfig>) => mail,
    }),
    HealthModule,
    EventsModule,
    UsersModule,
    RegistrationsModule,
    SeatsModule,
    AuthModule,
    GqlModule,
  ],
  providers: [
    // useExisting, not useClass: under its own name a test can replace it
    RateLimitGuard,
    { provide: APP_GUARD, useExisting: RateLimitGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useValue: new TimeoutInterceptor(5000) },
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe(VALIDATION),
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('{*splat}');
  }
}
