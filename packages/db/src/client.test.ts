import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb } from './client.js';

// Integration test against a real Postgres (`pnpm db:up`). No mocks, no skip:
// if the database is unreachable the test must fail loudly.
// `DATABASE_URL` comes from the environment or the root `.env` (loaded in vitest.config.ts).
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not set (export it or add it to the root .env)');
}

describe('createDb (integration, real Postgres)', () => {
  let handle: ReturnType<typeof createDb>;

  beforeAll(() => {
    handle = createDb(DATABASE_URL);
  });

  afterAll(async () => {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
    await handle?.close();
  });

  it('connects to the database and executes `select 1`', async () => {
    const rows = await handle.db.execute<{ one: number }>(sql`select 1 as one`);

    expect(Array.from(rows)).toEqual([{ one: 1 }]);
  });

  it('has the pg_trgm extension installed after migrations', async () => {
    const rows = await handle.db.execute<{ installed: number }>(
      sql`select 1 as installed from pg_extension where extname = 'pg_trgm'`,
    );

    expect(Array.from(rows)).toEqual([{ installed: 1 }]);
  });
});
