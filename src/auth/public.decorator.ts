import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

// the door stays open: AuthGuard does not look at the token at all
export const Public = () => SetMetadata(IS_PUBLIC, true);
