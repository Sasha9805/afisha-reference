// npm run openapi:export — writes openapi.json. Needs no database and no Redis
import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { createOpenApi } from './openapi.js';

const app = await NestFactory.create(AppModule, {
  preview: true, // read the classes, but create nothing and connect nowhere
  logger: ['error'],
});
const document = createOpenApi(app);
await writeFile('openapi.json', `${JSON.stringify(document, null, 2)}\n`);
console.log(`openapi.json: ${Object.keys(document.paths).length} paths`);
await app.close();
