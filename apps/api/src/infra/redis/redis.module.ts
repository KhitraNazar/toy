import { Global, Inject, Logger, Module, type OnApplicationShutdown } from '@nestjs/common';
import { Redis } from 'ioredis';
import { ConfigService } from '../../config/config.service.js';

/** DI token for the shared ioredis client. */
export const REDIS = Symbol('REDIS');

const MAX_RECONNECT_DELAY_MS = 2000;
const QUIT_TIMEOUT_MS = 1000;

function createRedisClient(url: string): Redis {
  const logger = new Logger('Redis');
  // The URL goes first: ioredis gives earlier arguments priority, so URL params
  // such as `?connectionName=` are not overridden by the options below.
  // The client connects in the background: the app boots even if Redis is down.
  const client = new Redis(url, {
    // Fail queued commands fast while disconnected instead of waiting for many reconnects.
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => Math.min(times * 200, MAX_RECONNECT_DELAY_MS),
  });

  // Without an `error` listener ioredis reports connection errors as unhandled.
  // Log once per outage, not on every reconnect attempt.
  let outageLogged = false;
  client.on('error', (error: NodeJS.ErrnoException) => {
    if (!outageLogged) {
      outageLogged = true;
      // Dual-stack ECONNREFUSED is an AggregateError with an empty message, so fall back to the code.
      const reason = error.message || error.code || error.name;
      logger.warn(`Redis connection error: ${reason}. Retrying in the background.`);
    }
  });
  client.on('ready', () => {
    if (outageLogged) {
      outageLogged = false;
      logger.log('Redis connection restored');
    }
  });

  return client;
}

@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Redis => createRedisClient(config.get('REDIS_URL')),
    },
  ],
  exports: [REDIS],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(@Inject(REDIS) private readonly client: Redis) {}

  async onApplicationShutdown(): Promise<void> {
    if (this.client.status === 'ready') {
      let timer: NodeJS.Timeout | undefined;
      try {
        await Promise.race([
          this.client.quit(),
          new Promise((resolve) => {
            timer = setTimeout(resolve, QUIT_TIMEOUT_MS);
          }),
        ]);
      } catch {
        // Falls through to disconnect().
      } finally {
        clearTimeout(timer);
      }
    }
    // Closes the socket if still open and cancels any pending reconnect timer.
    this.client.disconnect(false);
  }
}
