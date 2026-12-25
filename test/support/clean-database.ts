import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import type { INestApplication } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { DataSource } from 'typeorm';
import { NOTIFICATIONS_QUEUE } from '../../src/notifications/notifications.queue.js';

export async function cleanDatabase(app: INestApplication): Promise<void> {
  const dataSource = app.get(DataSource);
  const database = String(dataSource.options.database);
  if (!database.endsWith('_test')) {
    throw new Error(`Refusing to clean "${database}": not a test database`);
  }
  // jobs of the previous test would find rows of this one
  await app
    .get<Queue>(getQueueToken(NOTIFICATIONS_QUEUE))
    .obliterate({ force: true });

  await app.get<Cache>(CACHE_MANAGER).clear();

  const tables = dataSource.entityMetadatas.map(
    ({ tablePath }) => `"${tablePath}"`,
  );
  await dataSource.query(
    `TRUNCATE TABLE ${tables.join(', ')} RESTART IDENTITY CASCADE`,
  );
}
