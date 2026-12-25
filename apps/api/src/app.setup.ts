import { type INestApplication, VersioningType } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { httpConfig } from './config/http.config.js';
import { uploadsConfig } from './config/uploads.config.js';
import { createOpenApi } from './openapi/openapi.js';

// @Version('2') lives at /v2/...; everything without a version stays where it
// is: the installed apps know these addresses.
// Apart from the rest, because the export of openapi.json needs only this
export function setupVersions(app: INestApplication): void {
  app.enableVersioning({ type: VersioningType.URI });
}

// what cannot be a provider; main.ts and the e2e tests both call it
export function setupApp(app: NestExpressApplication): void {
  const { corsOrigins, docs, trustProxy } = app.get<
    ConfigType<typeof httpConfig>
  >(httpConfig.KEY);
  setupVersions(app);
  // A proxy keeps its connections to us open and sends the next request into an old
  // one. If we close first (Node: after 5 seconds of silence), that request dies
  // with 502. So we wait longer than the proxy: nginx and the load balancer of
  // AWS wait 60 seconds
  app.getHttpServer().keepAliveTimeout = 65_000;
  // whose address is `req.ip`: of the proxy or of the client. The limits of
  // requests count by it. A number, never `true`: see prod-02
  app.set('trust proxy', trustProxy);
  app.use(helmet());
  app.enableCors({
    origin: corsOrigins,
    // without this list a page in the browser cannot read these headers
    exposedHeaders: [
      'X-Request-Id',
      'Location',
      'Retry-After',
      'Deprecation',
      'Sunset',
    ],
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
