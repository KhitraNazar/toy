import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

export interface DbHandle {
  db: PostgresJsDatabase;
  close: () => Promise<void>;
}

export interface CreateDbOptions {
  /** Seconds to wait for a TCP connection + startup handshake. Default 5. */
  connectTimeoutSeconds?: number;
  /** Seconds `close()` waits for running queries before destroying connections. Default 1. */
  closeTimeoutSeconds?: number;
}

const DEFAULT_CONNECT_TIMEOUT_SECONDS = 5;
const DEFAULT_CLOSE_TIMEOUT_SECONDS = 1;

export function createDb(url: string, options: CreateDbOptions = {}): DbHandle {
  const client = postgres(url, {
    connect_timeout: options.connectTimeoutSeconds ?? DEFAULT_CONNECT_TIMEOUT_SECONDS,
  });
  const db = drizzle(client);
  const closeTimeout = options.closeTimeoutSeconds ?? DEFAULT_CLOSE_TIMEOUT_SECONDS;

  return {
    db,
    // A bounded end: a hung server must not block shutdown.
    close: () => client.end({ timeout: closeTimeout }),
  };
}
