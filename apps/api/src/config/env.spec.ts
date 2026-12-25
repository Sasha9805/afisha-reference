import { validateEnv } from './env.js';

describe('validateEnv in production', () => {
  const good = {
    NODE_ENV: 'production',
    DB_USER: 'app',
    DB_PASSWORD: 'long-random-text',
    DB_NAME: 'app',
    JWT_SECRET: 'x'.repeat(32),
  };

  it('takes our own secrets', () => {
    const env = validateEnv(good);
    expect(env.DOCS_ENABLED).toBe('false'); // closed, if nobody said otherwise
    expect(env.LOG_LEVEL).toBe('log');
  });

  it('refuses the values of .env.example, and does not repeat them', () => {
    const example = {
      ...good,
      DB_PASSWORD: 'afisha-local',
      JWT_SECRET: 'local-only-change-me-local-only-change-me',
      DB_LOG_SQL: 'true',
    };
    expect(() => validateEnv(example)).toThrow(
      /DB_PASSWORD - is the value from .env.example\n.*JWT_SECRET - is the value from .env.example\n.*DB_LOG_SQL=true/,
    );
    expect(() => validateEnv(example)).not.toThrow(/change-me/);
    expect(() =>
      validateEnv({ ...example, NODE_ENV: 'development' }),
    ).not.toThrow();
  });

  it('wants an address for the covers only together with a bucket', () => {
    const bucket = { ...good, COVERS_BUCKET: 'covers' };
    expect(() => validateEnv(bucket)).toThrow('COVERS_URL');
    expect(() =>
      validateEnv({ ...bucket, COVERS_URL: 'https://web.example.com/' }),
    ).toThrow('COVERS_URL');
    validateEnv({ ...bucket, COVERS_URL: 'https://web.example.com' });
  });
});
