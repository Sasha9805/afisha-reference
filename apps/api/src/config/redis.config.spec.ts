import { notifierTransport } from '../notifier/notifier.transport.js';
import { validateEnv } from './env.js';
import { redisConfig } from './redis.config.js';

describe('redisConfig: TLS', () => {
  beforeEach(() => {
    vi.stubEnv('DB_USER', 'app');
    vi.stubEnv('DB_PASSWORD', 'long-random-text');
    vi.stubEnv('DB_NAME', 'app');
    vi.stubEnv('JWT_SECRET', 'x'.repeat(32));
  });
  afterEach(() => vi.unstubAllEnvs());

  it('is off, if nobody asked', () => {
    expect(redisConfig().tls).toBeUndefined();
  });

  it('is on for every user of Redis, the notifier too', () => {
    vi.stubEnv('REDIS_TLS', 'true');
    vi.stubEnv('NOTIFIER_TRANSPORT', 'redis');
    expect(redisConfig().tls).toEqual({});
    expect(notifierTransport(validateEnv(process.env)).options).toMatchObject({
      tls: {},
    });
  });

  it('understands only true and false', () => {
    vi.stubEnv('REDIS_TLS', '1');
    expect(() => redisConfig()).toThrow('REDIS_TLS=1');
  });
});
