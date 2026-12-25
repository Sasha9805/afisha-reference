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
import { ApiErrors } from '../openapi/api-errors.decorator.js';
import {
  RegistrationResponse,
  SeatsResponse,
} from './dto/registrations.response.js';
import { RegistrationsService } from './registrations.service.js';

@Controller('events/:id')
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Post('registrations')
  @ApiErrors({
    404: ['EVENT_NOT_FOUND'],
    409: ['EVENT_FULL', 'EVENT_CLOSED', 'ALREADY_REGISTERED'],
  })
  async register(
    @Param('id', ParseIdPipe) eventId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<RegistrationResponse> {
    const { id, createdAt } = await this.registrations.register(eventId, user);
    return { id, eventId, userId: user.id, createdAt };
  }

  // «my registration», so its id is not needed in the path
  @Delete('registrations')
  @ApiErrors({ 404: ['REGISTRATION_NOT_FOUND'] })
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(
    @Param('id', ParseIdPipe) eventId: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.registrations.cancel(eventId, user.id);
  }

  @OptionalAuth()
  @Get('seats')
  @ApiErrors({ 404: ['EVENT_NOT_FOUND'] })
  seats(
    @Param('id', ParseIdPipe) eventId: number,
    @CurrentUser() user?: AuthUser,
  ): Promise<SeatsResponse> {
    return this.registrations.seats(eventId, user);
  }
}
