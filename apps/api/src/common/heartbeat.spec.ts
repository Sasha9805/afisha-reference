import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startHeartbeat } from './heartbeat.js';

describe('startHeartbeat', () => {
  const folder = mkdtempSync(join(tmpdir(), 'afisha-'));
  const file = join(folder, 'alive');

  beforeEach(() => vi.useFakeTimers({ now: new Date('2027-01-01T00:00:00Z') }));
  afterEach(() => vi.useRealTimers());
  afterAll(() => rmSync(folder, { recursive: true }));

  it('writes at once and then every ten seconds', () => {
    startHeartbeat(file);
    expect(readFileSync(file, 'utf8')).toBe('2027-01-01T00:00:00.000Z');
    vi.advanceTimersByTime(20_000);
    expect(readFileSync(file, 'utf8')).toBe('2027-01-01T00:00:20.000Z');
  });

  it('falls at once, if it cannot write', () => {
    expect(() => startHeartbeat(join(folder, 'no', 'alive'))).toThrow('ENOENT');
  });
});
