import { Logger } from '@nestjs/common';

// Nest waits for every hook without a limit, and one hook that never ends
// keeps the process alive. `docker stop` kills after 10 seconds without a
// word; we leave a little earlier, with a line in the log
export function limitShutdown(ms: number): void {
  const start = () => {
    setTimeout(() => {
      Logger.error(`Not stopped in ${ms} ms, exit by force`, 'Shutdown');
      process.exit(1);
    }, ms).unref(); // the timer itself must not keep the process
  };
  process.once('SIGTERM', start);
  process.once('SIGINT', start);
}
