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
  Put,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOkResponse } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { OptionalAuth } from '../auth/optional-auth.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { ListInterceptor } from '../common/list.interceptor.js';
import { NotEmptyBodyPipe } from '../common/not-empty-body.pipe.js';
import { ParseIdPipe } from '../common/parse-id.pipe.js';
import { TimeLimit } from '../common/time-limit.decorator.js';
import { ApiErrors } from '../openapi/api-errors.decorator.js';
import { COVER_BODY, COVER_UPLOAD, coverFilePipe } from './cover-file.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { ListEventsQuery } from './dto/list-events.query.js';
import { RescheduleEventDto } from './dto/reschedule-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventList, EventPage, EventResponse } from './dto/events.response.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @Roles(['organizer', 'admin'])
  @ApiErrors({
    403: ['ROLE_NOT_ALLOWED'],
    422: ['CAPACITY_OVER_LIMIT', 'EVENT_IN_THE_PAST'],
  })
  async create(
    @Body() createEventDto: CreateEventDto,
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<EventResponse> {
    const event = await this.eventsService.create(createEventDto, user.id);
    response.location(`/events/${event.id}`);
    return event;
  }

  @OptionalAuth()
  @Get()
  findAll(
    @Query() query: ListEventsQuery,
    @CurrentUser() user?: AuthUser,
  ): Promise<EventPage> {
    return this.eventsService.findAll(query, user);
  }

  @Public()
  @Get('upcoming')
  @UseInterceptors(ListInterceptor)
  // the interceptor changes the answer, and the type of the method knows nothing
  @ApiOkResponse({ type: EventList })
  @Header('Cache-Control', 'public, max-age=30')
  findUpcoming(
    @Query('days', new ParseIntPipe({ optional: true })) days: number = 90,
  ) {
    return this.eventsService.findUpcoming(days);
  }

  @OptionalAuth()
  @Get(':id')
  @ApiErrors({ 404: ['EVENT_NOT_FOUND'] })
  findOne(
    @Param('id', ParseIdPipe) id: number,
    @CurrentUser() user?: AuthUser,
  ): Promise<EventResponse> {
    return this.eventsService.findOne(id, user);
  }

  @Patch(':id')
  @ApiErrors({
    403: ['NOT_YOUR_EVENT'],
    404: ['EVENT_NOT_FOUND'],
    422: ['CAPACITY_OVER_LIMIT'],
  })
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body(NotEmptyBodyPipe) updateEventDto: UpdateEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<EventResponse> {
    return this.eventsService.update(id, updateEventDto, user);
  }

  @Patch(':id/schedule')
  @ApiErrors({
    403: ['NOT_YOUR_EVENT'],
    404: ['EVENT_NOT_FOUND'],
    422: ['EVENT_IN_THE_PAST'],
  })
  reschedule(
    @Param('id', ParseIdPipe) id: number,
    @Body() rescheduleEventDto: RescheduleEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<EventResponse> {
    return this.eventsService.reschedule(id, rescheduleEventDto.startsAt, user);
  }

  @Post(':id/publish')
  @ApiErrors({
    403: ['NOT_YOUR_EVENT'],
    404: ['EVENT_NOT_FOUND'],
    409: ['EVENT_NOT_DRAFT'],
  })
  @HttpCode(HttpStatus.OK)
  publish(
    @Param('id', ParseIdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<EventResponse> {
    return this.eventsService.publish(id, user);
  }

  @Put(':id/cover')
  @TimeLimit(60_000) // the time of the upload counts too, and mobile internet is slow
  @UseInterceptors(FileInterceptor('cover', COVER_UPLOAD))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: COVER_BODY })
  @ApiErrors({
    403: ['NOT_YOUR_EVENT'],
    404: ['EVENT_NOT_FOUND'],
    413: ['PAYLOAD_TOO_LARGE'],
    422: ['COVER_NOT_IMAGE'],
  })
  setCover(
    @Param('id', ParseIdPipe) id: number,
    @UploadedFile(coverFilePipe) file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
  ): Promise<EventResponse> {
    return this.eventsService.setCover(id, file, user);
  }

  @Delete(':id')
  @ApiErrors({ 403: ['NOT_YOUR_EVENT'], 404: ['EVENT_NOT_FOUND'] })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseIdPipe) id: number,
    @CurrentUser() user: AuthUser,
  ): Promise<void> {
    return this.eventsService.remove(id, user);
  }
}
