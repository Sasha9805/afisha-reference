import { Controller, ServiceUnavailableException } from '@nestjs/common';
import { firstValueFrom, NEVER, of } from 'rxjs';
import { httpContext } from '../../test/support/http-context.js';
import { TimeLimit } from './time-limit.decorator.js';
import { TimeoutInterceptor } from './timeout.interceptor.js';

@Controller()
class Demo {
  usual() {}

  @TimeLimit(60_000)
  slow() {}
}

describe('TimeoutInterceptor', () => {
  const interceptor = new TimeoutInterceptor(5000);
  // «the handler» is an Observable: `of` answers at once, NEVER never
  const run = (method: keyof Demo, answer = NEVER) =>
    firstValueFrom(
      interceptor.intercept(httpContext(Demo, method), {
        handle: () => answer,
      }),
    );

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('does not touch a quick answer', async () => {
    await expect(run('usual', of('ok') as never)).resolves.toBe('ok');
  });

  it('answers 503 after 5 seconds', async () => {
    const result = expect(run('usual')).rejects.toThrow(
      ServiceUnavailableException,
    );
    await vi.advanceTimersByTimeAsync(5000); // no real waiting
    await result;
  });

  it('gives a slow route its own time', async () => {
    const settled = vi.fn();
    run('slow').then(settled, settled);
    await vi.advanceTimersByTimeAsync(59_999);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toHaveBeenCalled();
  });
});
