import { SetMetadata } from '@nestjs/common';

export const IS_AUTH_OPTIONAL = 'isAuthOptional';

// guests may come in; but a token, if it is sent, must be good
export const OptionalAuth = () => SetMetadata(IS_AUTH_OPTIONAL, true);
