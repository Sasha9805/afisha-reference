import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiSecurity } from '@nestjs/swagger';

export const IS_PUBLIC = 'isPublic';

// the door stays open: AuthGuard does not look at the token at all
export const Public = () =>
  applyDecorators(
    SetMetadata(IS_PUBLIC, true),
    ApiSecurity({}), // for the document: nothing is needed
  );
