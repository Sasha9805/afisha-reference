import { ArgumentsHost, Catch, HttpException, Logger } from '@nestjs/common';
import type { ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

@Catch(HttpException)
export class TraceFilter implements ExceptionFilter<HttpException> {
  private readonly logger = new Logger('6 filter');

  catch(exception: HttpException, host: ArgumentsHost) {
    this.logger.log(`caught ${exception.name}: ${exception.message}`);

    const response = host.switchToHttp().getResponse<Response>();
    response.status(exception.getStatus()).json({ caught: exception.message });
  }
}
