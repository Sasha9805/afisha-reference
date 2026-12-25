import { Transport } from '@nestjs/microservices';

export const NOTIFIER_TRANSPORTS = ['tcp', 'redis'] as const;

interface Settings {
  NOTIFIER_TRANSPORT: (typeof NOTIFIER_TRANSPORTS)[number];
  NOTIFIER_HOST: string;
  NOTIFIER_PORT: number;
  REDIS_HOST: string;
  REDIS_PORT: number;
  REDIS_TLS: 'true' | 'false';
}

// one function for both sides: they must not choose different ways
export function notifierTransport(env: Settings) {
  if (env.NOTIFIER_TRANSPORT === 'redis') {
    return {
      transport: Transport.REDIS as const,
      options: {
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        tls: env.REDIS_TLS === 'true' ? {} : undefined,
        // by default there are no attempts: after one break of the connection
        // the service would be alive and deaf
        retryAttempts: Infinity,
        retryDelay: 1000,
      },
    };
  }
  return {
    transport: Transport.TCP as const,
    options: { host: env.NOTIFIER_HOST, port: env.NOTIFIER_PORT },
  };
}
