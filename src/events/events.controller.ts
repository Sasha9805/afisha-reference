import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  create(
    @Body() createEventDto: CreateEventDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const event = this.eventsService.create(createEventDto);
    response.location(`/events/${event.id}`);
    return event;
  }

  @Get()
  findAll(@Query('status') status?: string, @Query('limit') limit?: string) {
    return this.eventsService.findAll({
      status,
      limit: limit === undefined ? undefined : Number(limit),
    });
  }

  @Get('upcoming')
  @Header('Cache-Control', 'public, max-age=30')
  findUpcoming() {
    return this.eventsService.findUpcoming();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateEventDto: UpdateEventDto) {
    return this.eventsService.update(+id, updateEventDto);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(@Param('id') id: string) {
    return this.eventsService.publish(+id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.eventsService.remove(+id);
  }
}
