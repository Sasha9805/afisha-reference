import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  getSchemaPath,
  type OpenAPIObject,
  SwaggerModule,
} from '@nestjs/swagger';
import { ErrorBody } from '../common/error-body.response.js';

type Operation = NonNullable<OpenAPIObject['paths'][string]['get']>;

export function createOpenApi(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Afisha API')
    .setDescription('Events and sign-ups. Errors: look at `errorCode`')
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
    // every route is closed, as in AuthGuard; @Public() and @OptionalAuth()
    // write their own rule
    .addSecurityRequirements('bearer')
    .build();
  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [ErrorBody],
  });

  for (const path of Object.values(document.paths)) {
    for (const operation of [
      path.get,
      path.post,
      path.put,
      path.patch,
      path.delete,
    ]) {
      if (operation) addCommonErrors(operation);
    }
  }
  return document;
}

// what guards and pipes answer is not visible in the handlers
function addCommonErrors(operation: Operation): void {
  const add = (status: number, codes: string) => {
    operation.responses[status] ??= {
      description: codes,
      content: {
        'application/json': { schema: { $ref: getSchemaPath(ErrorBody) } },
      },
    };
  };
  if (operation.requestBody || operation.parameters?.length) {
    add(400, 'VALIDATION_FAILED, BAD_REQUEST');
  }
  const canUseToken = operation.security?.some((rule) => 'bearer' in rule);
  if (!operation.security || canUseToken) {
    add(401, 'TOKEN_MISSING, TOKEN_EXPIRED, TOKEN_INVALID');
  }
  add(429, 'TOO_MANY_REQUESTS, see the header Retry-After');
}
