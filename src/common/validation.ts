import type { ValidationPipeOptions } from '@nestjs/common';

// apart from AppModule: the tests of DTOs must use the same settings
export const VALIDATION: ValidationPipeOptions = {
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  errorFormat: 'grouped',
};
