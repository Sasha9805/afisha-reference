// npm run db:seed — deletes everything and writes example data. Development only
import { mkdir, rm } from 'node:fs/promises';
import { getQueueToken } from '@nestjs/bullmq';
import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import { Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { Queue } from 'bullmq';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module.js';
import { PasswordService } from '../auth/password.service.js';
import { mailConfig } from '../config/mail.config.js';
import { Event, type EventStatus } from '../events/entities/event.entity.js';
import { NOTIFICATIONS_QUEUE } from '../notifications/notifications.queue.js';
import { Registration } from '../registrations/entities/registration.entity.js';
import { User, type UserRole } from '../users/entities/user.entity.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const PASSWORD = 'afisha-demo'; // of every example user

const USERS: [name: string, role: UserRole][] = [
  ['Admin', 'admin'],
  ['Ann', 'organizer'],
  ['Boris', 'organizer'],
  ['Vera', 'user'],
  ['Gleb', 'user'],
  ['Dina', 'user'],
];

// days from today, so the examples do not get old
const EVENTS: [
  title: string,
  organizer: string,
  days: number,
  capacity: number,
  status: EventStatus,
  guests: string[],
][] = [
  ['RN meetup', 'Ann', 7, 30, 'published', ['Vera', 'Gleb']],
  ['TypeScript night', 'Ann', 14, 2, 'published', ['Vera', 'Dina']],
  ['Nest breakfast', 'Boris', 21, 1, 'published', []],
  ['GraphQL lecture', 'Boris', 60, 100, 'published', ['Gleb']],
  ['Secret party', 'Ann', 30, 10, 'draft', []],
  ['Rainy picnic', 'Boris', 10, 20, 'cancelled', []],
];

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed is not for production: it deletes all data');
  }
  // the whole application without the HTTP server
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  const passwords = app.get(PasswordService);
  const now = Date.now();

  // the ids start from 1 again, so old jobs, letters and answers
  // would be about others
  await app
    .get<Queue>(getQueueToken(NOTIFICATIONS_QUEUE))
    .obliterate({ force: true });
  await app.get<Cache>(CACHE_MANAGER).clear();
  const { outbox } = app.get<ConfigType<typeof mailConfig>>(mailConfig.KEY);
  if (outbox) {
    await rm(outbox, { recursive: true, force: true });
    await mkdir(outbox, { recursive: true });
  }

  await app.get(DataSource).transaction(async (manager) => {
    await manager.query(
      'TRUNCATE TABLE "users", "events", "registrations", "sessions" RESTART IDENTITY CASCADE',
    );

    const users = new Map<string, User>();
    for (const [name, role] of USERS) {
      const email = `${name.toLowerCase()}@example.com`;
      const passwordHash = await passwords.hash(PASSWORD);
      users.set(
        name,
        await manager.save(User, { name, role, email, passwordHash }),
      );
    }

    for (const [title, organizer, days, capacity, status, guests] of EVENTS) {
      const event = await manager.save(Event, {
        title,
        description: `${title}: talks, questions, tea`,
        startsAt: new Date(now + days * DAY_MS),
        capacity,
        status,
        organizer: users.get(organizer),
      });
      for (const guest of guests) {
        await manager.save(Registration, { event, user: users.get(guest) });
      }
    }
  });

  new Logger('Seed').warn(`${USERS.length} users, ${EVENTS.length} events`);
  await app.close();
}
await seed();
