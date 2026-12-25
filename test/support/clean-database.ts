import type { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';

export async function cleanDatabase(app: INestApplication): Promise<void> {
  const dataSource = app.get(DataSource);
  const database = String(dataSource.options.database);
  if (!database.endsWith('_test')) {
    throw new Error(`Refusing to clean "${database}": not a test database`);
  }
  await dataSource.query('TRUNCATE TABLE "events" RESTART IDENTITY CASCADE');
}
