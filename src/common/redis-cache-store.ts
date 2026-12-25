import { Logger } from '@nestjs/common';
import KeyvRedis from '@keyv/redis';
import { Keyv } from 'keyv';

// Without the cache the app is slower, but it must work
export function redisCacheStore(url: string): Keyv {
  const logger = new Logger('Cache');
  const redis = new KeyvRedis(
    // one try; the next request will try again
    { url, socket: { reconnectStrategy: false } },
    // and do not wait: the database is faster than a dead cache
    { connectionTimeout: 300, throwOnConnectError: false },
  );
  const store = new Keyv({ store: redis, namespace: 'cache' });
  // an `error` that nobody listens to stops the whole process
  store.on('error', (error: Error) => logger.warn(error.message));
  return store;
}
