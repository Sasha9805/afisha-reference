import { type ExecutionContext, type Type } from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host.js';

// The same class Nest itself gives to guards and interceptors.
// `method` is the real method of the real controller: its decorators are read
export function httpContext<T extends object>(
  controller: Type<T>,
  method: keyof T & string,
  request: object = {},
  response: object = {},
): ExecutionContext {
  const handler = controller.prototype[method] as () => unknown;
  const context = new ExecutionContextHost(
    [request, response],
    controller,
    handler,
  );
  context.setType('http');
  return context;
}
