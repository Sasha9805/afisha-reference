import { ConsoleLogger, type LogLevel } from '@nestjs/common';
import { getRequestId } from './request-context.js';

export class AppLogger extends ConsoleLogger {
  // one line of text, for the terminal
  protected override formatMessage(
    ...args: Parameters<ConsoleLogger['formatMessage']>
  ): string {
    const line = super.formatMessage(...args);
    const requestId = getRequestId();
    return requestId ? `${line.trimEnd()} [${requestId}]\n` : line;
  }

  // one JSON object, for a log system
  protected override getJsonLogObject(
    ...args: Parameters<ConsoleLogger['getJsonLogObject']>
  ) {
    return { ...super.getJsonLogObject(...args), requestId: getRequestId() };
  }
}

// For main.ts and the other processes. Before DI, so straight from process.env
export function createLogger(): AppLogger {
  const { LOG_FORMAT, LOG_LEVEL = 'log' } = process.env;
  return new AppLogger({
    json: LOG_FORMAT === 'json',
    logLevels: [LOG_LEVEL as LogLevel],
  });
}
