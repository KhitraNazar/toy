import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

export interface DbHandle {
  db: PostgresJsDatabase;
  close: () => Promise<void>;
}

export function createDb(url: string): DbHandle {
  const client = postgres(url);
  const db = drizzle(client);

  return {
    db,
    close: () => client.end(),
  };
}
