import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { OptionalAuth } from '../auth/optional-auth.decorator.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { RegistrationsService } from './registrations.service.js';

@Controller('events/:id')
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Post('registrations')
  async register(
    @Param('id', ParseIdPipe) eventId: number,
    @CurrentUser() user: AuthUser,
  ) {
    const { id, createdAt } = await this.registrations.register(eventId, user);
    return { id, eventId, userId: user.id, createdAt };
  }

  // «my registration», so its id is not needed in the path
  @Delete('registrations')
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(
    @Param('id', ParseIdPipe) eventId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.registrations.cancel(eventId, user.id);
  }

  @OptionalAuth()
  @Get('seats')
  seats(
    @Param('id', ParseIdPipe) eventId: number,
    @CurrentUser() user?: AuthUser,
  ) {
    return this.registrations.seats(eventId, user);
  }
}
