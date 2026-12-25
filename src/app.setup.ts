import type { ConfigType } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { httpConfig } from './config/http.config.js';
import { uploadsConfig } from './config/uploads.config.js';
import { createOpenApi } from './openapi/openapi.js';

// what cannot be a provider; main.ts and the e2e tests both call it
export function setupApp(app: NestExpressApplication): void {
  const { corsOrigins, docs } = app.get<ConfigType<typeof httpConfig>>(
    httpConfig.KEY,
  );
  app.use(helmet());
  app.enableCors({
    origin: corsOrigins,
    // without this list a page in the browser cannot read these headers
    exposedHeaders: ['X-Request-Id', 'Location', 'Retry-After'],
    maxAge: 600, // the browser asks about the same route once in 10 minutes
  });

  if (docs) {
    // a function: the document is made at the first visit, not at every start
    SwaggerModule.setup('docs', app, () => createOpenApi(app), {
      jsonDocumentUrl: 'openapi.json',
    });
  }

  // ordinary files, past the guards and interceptors: a cover is not a secret.
  // A new cover has a new name, so a client may keep the old one forever
  const { coversDir } = app.get<ConfigType<typeof uploadsConfig>>(
    uploadsConfig.KEY,
  );
  app.useStaticAssets(coversDir, {
    prefix: '/covers/',
    index: false,
    immutable: true,
    maxAge: '365d',
    // helmet forbids pages of other origins to show our pictures
    setHeaders: (response) =>
      response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
  });
}
