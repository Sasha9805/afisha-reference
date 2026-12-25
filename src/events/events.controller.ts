import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Res,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { OptionalAuth } from '../auth/optional-auth.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { ListInterceptor } from '../common/list.interceptor.js';
import { NotEmptyBodyPipe } from '../common/not-empty-body.pipe.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import { RescheduleEventDto } from './dto/reschedule-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @Roles(['organizer', 'admin'])
  async create(
    @Body() createEventDto: CreateEventDto,
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    const event = await this.eventsService.create(createEventDto, user.id);
    response.location(`/events/${event.id}`);
    return event;
  }

  @OptionalAuth()
  @Get()
  findAll(@Query() query: ListEventsQuery, @CurrentUser() user?: AuthUser) {
    return this.eventsService.findAll(query, user);
  }

  @Public()
  @Get('upcoming')
  @UseInterceptors(ListInterceptor)
  @Header('Cache-Control', 'public, max-age=30')
  findUpcoming(
    @Query('days', new ParseIntPipe({ optional: true })) days: number = 90,
  ) {
    return this.eventsService.findUpcoming(days);
  }

  @OptionalAuth()
  @Get(':id')
  findOne(
    @Param('id', ParseIdPipe) id: number,
    @CurrentUser() user?: AuthUser,
  ) {
    return this.eventsService.findOne(id, user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body(NotEmptyBodyPipe) updateEventDto: UpdateEventDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.eventsService.update(id, updateEventDto, user);
  }

  @Patch(':id/schedule')
  reschedule(
    @Param('id', ParseIdPipe) id: number,
    @Body() rescheduleEventDto: RescheduleEventDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.eventsService.reschedule(id, rescheduleEventDto.startsAt, user);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(@Param('id', ParseIdPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.eventsService.publish(id, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIdPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.eventsService.remove(id, user);
  }
}
