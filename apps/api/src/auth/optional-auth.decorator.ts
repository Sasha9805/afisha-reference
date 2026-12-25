import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiSecurity } from '@nestjs/swagger';

export const IS_AUTH_OPTIONAL = 'isAuthOptional';

// guests may come in; but a token, if it is sent, must be good
export const OptionalAuth = () =>
  applyDecorators(
    SetMetadata(IS_AUTH_OPTIONAL, true),
    ApiSecurity({}), // for the document: nothing...
    ApiSecurity('bearer'), // ...or a token
  );
