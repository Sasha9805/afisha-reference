import { ConsoleLogger } from '@nestjs/common';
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
