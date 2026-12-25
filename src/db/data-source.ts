// For the TypeORM command line only. The app itself uses TypeOrmModule.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { dbConfig } from '../config/db.config.js';

const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
if (existsSync(envFile)) process.loadEnvFile(envFile);

// this file runs from dist/db, so the paths lead to compiled .js files
const dist = join(import.meta.dirname, '..');

export default new DataSource({
  type: 'postgres',
  ...dbConfig(),
  entities: [join(dist, '**/*.entity.js')],
  migrations: [join(dist, 'db/migrations/*.js')],
  synchronize: false,
});
