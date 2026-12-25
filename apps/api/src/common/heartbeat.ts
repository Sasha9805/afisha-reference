import { writeFileSync } from 'node:fs';

// For a process without a port: nobody can knock at it. It touches a file while
// its event loop turns, and the health check of the container looks at the age
// of the file. A dead Redis does not stop it: a restart does not repair Redis
export function startHeartbeat(file: string, everyMs = 10_000): void {
  const beat = () => writeFileSync(file, new Date().toISOString());
  beat(); // no right to write: the process falls now, not in a minute
  setInterval(beat, everyMs).unref(); // the timer itself must not keep the process
}
