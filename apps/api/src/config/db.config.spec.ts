import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dbConfig } from './db.config.js';

describe('dbConfig: TLS', () => {
  const folder = mkdtempSync(join(tmpdir(), 'afisha-'));
  const ca = join(folder, 'ca.pem');

  beforeEach(() => {
    vi.stubEnv('DB_USER', 'app');
    vi.stubEnv('DB_PASSWORD', 'long-random-text');
    vi.stubEnv('DB_NAME', 'app');
    vi.stubEnv('JWT_SECRET', 'x'.repeat(32));
  });
  afterEach(() => vi.unstubAllEnvs());
  afterAll(() => rmSync(folder, { recursive: true }));

  it('is off, if nobody asked', () => {
    expect(dbConfig().ssl).toBe(false);
  });

  it('trusts the certificates from the file and still checks the server', () => {
    writeFileSync(ca, 'PEM');
    vi.stubEnv('DB_SSL', 'true');
    vi.stubEnv('DB_SSL_CA', ca);
    expect(dbConfig().ssl).toEqual({ ca: 'PEM' }); // no rejectUnauthorized: false
  });

  it('does not start without the file: silence would be an open door', () => {
    vi.stubEnv('DB_SSL', 'true');
    vi.stubEnv('DB_SSL_CA', join(folder, 'nothing.pem'));
    expect(() => dbConfig()).toThrow('nothing.pem');
  });

  it('understands only true and false', () => {
    vi.stubEnv('DB_SSL', 'yes');
    expect(() => dbConfig()).toThrow('DB_SSL=yes');
  });
});
