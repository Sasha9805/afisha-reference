import type { INestApplication } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import helmet from 'helmet';
import { httpConfig } from './config/http.config.js';

// what cannot be a provider; main.ts and the e2e tests both call it
export function setupApp(app: INestApplication): void {
  const { corsOrigins } = app.get<ConfigType<typeof httpConfig>>(
    httpConfig.KEY,
  );
  app.use(helmet());
  app.enableCors({
    origin: corsOrigins,
    // without this list a page in the browser cannot read these headers
    exposedHeaders: ['X-Request-Id', 'Location', 'Retry-After'],
    maxAge: 600, // the browser asks about the same route once in 10 minutes
  });
}
