import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ActingUserId } from '../common/acting-user-id.decorator.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { RegistrationsService } from './registrations.service.js';

@Controller('events/:id')
export class RegistrationsController {
  constructor(private readonly registrations: RegistrationsService) {}

  @Post('registrations')
  async register(
    @Param('id', ParseIdPipe) eventId: number,
    @ActingUserId('x-user-id', ParseIdPipe) userId: number,
  ) {
    const { id, createdAt } = await this.registrations.register(
      eventId,
      userId,
    );
    return { id, eventId, userId, createdAt };
  }

  // «my registration», so its id is not needed in the path
  @Delete('registrations')
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(
    @Param('id', ParseIdPipe) eventId: number,
    @ActingUserId('x-user-id', ParseIdPipe) userId: number,
  ) {
    return this.registrations.cancel(eventId, userId);
  }

  @Get('seats')
  seats(@Param('id', ParseIdPipe) eventId: number) {
    return this.registrations.seats(eventId);
  }
}
