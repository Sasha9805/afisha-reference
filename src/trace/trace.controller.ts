import {
  ConflictException,
  Controller,
  Get,
  Logger,
  Param,
  Query,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { TraceFilter } from './trace.filter.js';
import { TraceGuard } from './trace.guard.js';
import { TraceInterceptor } from './trace.interceptor.js';
import { TracePipe } from './trace.pipe.js';

@Controller('trace')
@UseGuards(TraceGuard)
@UseInterceptors(TraceInterceptor)
@UseFilters(TraceFilter)
export class TraceController {
  private readonly logger = new Logger('5 handler');

  @Get(':id')
  findOne(@Param('id', TracePipe) id: number, @Query('fail') fail?: string) {
    this.logger.log(`id is ${id}, a ${typeof id}`);
    if (fail !== undefined) throw new ConflictException('failed on purpose');
    return { id };
  }
}
