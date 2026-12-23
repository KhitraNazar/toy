import 'reflect-metadata';
import { createServer, type Server, type Socket } from 'node:net';
import { createDb, type DbHandle } from '@toy-shop/db';
import { healthResponseSchema } from '@toy-shop/shared';
import { sql } from 'drizzle-orm';
import { Redis } from 'ioredis';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp, type HttpApp } from '../src/app.factory.js';
import type { ErrorBody } from '../src/common/filters/all-exceptions.filter.js';
import { AppModule } from '../src/app.module.js';

// E2e tests against real Postgres and Redis (`pnpm db:up`). No mocks, no skip:
// if a service is unreachable where it should be up, the tests must fail loudly.
// DATABASE_URL and REDIS_URL come from the environment or the root `.env` (loaded in vitest.config.ts).
const DATABASE_URL = process.env.DATABASE_URL;
const REDIS_URL = process.env.REDIS_URL;
if (!DATABASE_URL || !REDIS_URL) {
  throw new Error(
    'DATABASE_URL and REDIS_URL must be set (export them or add them to the root .env)',
  );
}

// Ports nothing listens on: connections are refused immediately.
const CLOSED_DATABASE_URL = 'postgres://toyshop:toyshop@localhost:5439/toyshop';
const CLOSED_REDIS_URL = 'redis://localhost:6390';

// A degraded dependency must not make /api/health hang on client retries.
const FAST_RESPONSE_MS = 3000;
const DEGRADED_TEST_TIMEOUT_MS = 5000;
const APP_BOOT_TIMEOUT_MS = 10_000;

/**
 * Boots the real app through the production path (`createApp(AppModule)`), but with an explicit
 * env source. `createApp(rootModule, { env })` makes `ConfigModule` parse `env` instead of
 * `process.env`, so the global environment is never mutated and tests cannot leak config into each other.
 */
function createAppWithEnv(overrides: Record<string, string>): Promise<HttpApp> {
  return createApp(AppModule, { env: { ...process.env, ...overrides } });
}

/** Boots and initialises an app with env overrides. */
async function startAppWithEnv(overrides: Record<string, string>): Promise<HttpApp> {
  const app = await createAppWithEnv(overrides);
  await app.init();
  return app;
}

function withQueryParam(url: string, name: string, value: string): string {
  const parsed = new URL(url);
  parsed.searchParams.set(name, value);
  return parsed.toString();
}

/** Retries `check` until it stops throwing or the deadline passes. */
async function eventually(check: () => Promise<void>, timeoutMs = 2000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      await check();
      return;
    } catch (error) {
      if (Date.now() > deadline) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
}

describe('GET /api/health (e2e, real Postgres and Redis)', () => {
  describe('when Postgres and Redis are up', () => {
    let app: HttpApp;

    beforeAll(async () => {
      app = await createApp(AppModule);
      await app.init();
    }, APP_BOOT_TIMEOUT_MS);

    afterAll(async () => {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
      await app?.close();
    });

    it('returns 200 with status, db and redis all ok', async () => {
      const res = await request(app.getHttpServer()).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/application\/json/);
      expect(res.body).toEqual({ status: 'ok', db: 'ok', redis: 'ok' });
      expect(healthResponseSchema.parse(res.body)).toEqual(res.body);
    });

    it('stays healthy on repeated calls (connections are reused, not exhausted)', async () => {
      for (let i = 0; i < 5; i++) {
        const res = await request(app.getHttpServer()).get('/api/health');
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ status: 'ok', db: 'ok', redis: 'ok' });
      }
    });
  });

  describe('when Redis is unreachable', () => {
    let app: HttpApp;

    beforeAll(async () => {
      app = await startAppWithEnv({ REDIS_URL: CLOSED_REDIS_URL });
    }, APP_BOOT_TIMEOUT_MS);

    afterAll(async () => {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
      await app?.close();
    });

    it(
      'returns 503 with status error, db ok, redis error, without hanging',
      async () => {
        const startedAt = Date.now();
        const res = await request(app.getHttpServer()).get('/api/health');
        const elapsedMs = Date.now() - startedAt;

        expect(res.status).toBe(503);
        expect(res.body).toEqual({ status: 'error', db: 'ok', redis: 'error' });
        expect(healthResponseSchema.parse(res.body)).toEqual(res.body);
        expect(elapsedMs).toBeLessThan(FAST_RESPONSE_MS);
      },
      DEGRADED_TEST_TIMEOUT_MS,
    );
  });

  describe('when Postgres is unreachable', () => {
    let app: HttpApp;

    beforeAll(async () => {
      app = await startAppWithEnv({ DATABASE_URL: CLOSED_DATABASE_URL });
    }, APP_BOOT_TIMEOUT_MS);

    afterAll(async () => {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
      await app?.close();
    });

    it(
      'returns 503 with status error, db error, redis ok, without hanging',
      async () => {
        const startedAt = Date.now();
        const res = await request(app.getHttpServer()).get('/api/health');
        const elapsedMs = Date.now() - startedAt;

        expect(res.status).toBe(503);
        expect(res.body).toEqual({ status: 'error', db: 'error', redis: 'ok' });
        expect(healthResponseSchema.parse(res.body)).toEqual(res.body);
        expect(elapsedMs).toBeLessThan(FAST_RESPONSE_MS);
      },
      DEGRADED_TEST_TIMEOUT_MS,
    );
  });

  describe('when both Postgres and Redis are unreachable', () => {
    let app: HttpApp;

    beforeAll(async () => {
      app = await startAppWithEnv({
        DATABASE_URL: CLOSED_DATABASE_URL,
        REDIS_URL: CLOSED_REDIS_URL,
      });
    }, APP_BOOT_TIMEOUT_MS);

    afterAll(async () => {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
      await app?.close();
    });

    it(
      'returns 503 with every field set to error',
      async () => {
        const res = await request(app.getHttpServer()).get('/api/health');

        expect(res.status).toBe(503);
        expect(res.body).toEqual({ status: 'error', db: 'error', redis: 'error' });
      },
      DEGRADED_TEST_TIMEOUT_MS,
    );
  });
});

describe('error format (global exception filter)', () => {
  let app: HttpApp;

  beforeAll(async () => {
    app = await createApp(AppModule);
    await app.init();
  }, APP_BOOT_TIMEOUT_MS);

  afterAll(async () => {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
    await app?.close();
  });

  it('returns 404 for an unknown route as { error: { code, message } }', async () => {
    const res = await request(app.getHttpServer()).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    const body = res.body as ErrorBody;
    expect(Object.keys(body)).toEqual(['error']);
    expect(body.error).toEqual(
      expect.objectContaining({
        code: expect.any(String) as unknown,
        message: expect.any(String) as unknown,
      }),
    );
    expect(body.error.code).not.toBe('');
    expect(body.error.message).not.toBe('');
  });
});

describe('graceful shutdown', () => {
  // Tag the app's connections so they can be found from the server side.
  const tag = `health-e2e-${process.pid}-${Date.now()}`;
  let probeDb: DbHandle;
  let probeRedis: Redis;

  beforeAll(() => {
    probeDb = createDb(DATABASE_URL);
    probeRedis = new Redis(REDIS_URL, { lazyConnect: true });
  });

  afterAll(async () => {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
    await probeDb?.close();
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
    probeRedis?.disconnect();
  });

  it('closes Postgres and Redis connections on app.close()', async () => {
    const app = await startAppWithEnv({
      DATABASE_URL: withQueryParam(DATABASE_URL, 'application_name', tag),
      REDIS_URL: withQueryParam(REDIS_URL, 'connectionName', tag),
    });
    try {
      // Make the app actually use both connections before shutting it down.
      await request(app.getHttpServer()).get('/api/health').expect(200);
    } finally {
      await app.close();
    }

    await eventually(async () => {
      const rows = await probeDb.db.execute<{ count: number }>(
        sql`select count(*)::int as count from pg_stat_activity where application_name = ${tag}`,
      );
      expect(Array.from(rows)).toEqual([{ count: 0 }]);
    });

    await eventually(async () => {
      const clients = String(await probeRedis.call('CLIENT', 'LIST'));
      const appClients = clients.split('\n').filter((line) => line.includes(` name=${tag} `));
      expect(appClients).toEqual([]);
    });
  });
});

describe('createApp(AppModule, { env })', () => {
  it(
    'uses the given env instead of process.env',
    async () => {
      const app = await startAppWithEnv({ REDIS_URL: CLOSED_REDIS_URL });
      try {
        // process.env still points at a live Redis, so only the injected env can produce this.
        expect(process.env.REDIS_URL).toBe(REDIS_URL);
        const res = await request(app.getHttpServer()).get('/api/health');
        expect(res.status).toBe(503);
        expect(res.body).toEqual({ status: 'error', db: 'ok', redis: 'error' });
      } finally {
        await app.close();
      }
    },
    DEGRADED_TEST_TIMEOUT_MS,
  );

  it(
    'does not modify process.env',
    async () => {
      const before = { ...process.env };
      const app = await startAppWithEnv({ REDIS_URL: CLOSED_REDIS_URL, API_PORT: '4999' });
      try {
        expect({ ...process.env }).toEqual(before);
      } finally {
        await app.close();
      }
    },
    APP_BOOT_TIMEOUT_MS,
  );

  it('validates the given env and rejects naming the invalid variable', async () => {
    // process.env is valid here; the failure must come from the injected env.
    await expect(createAppWithEnv({ DATABASE_URL: 'not a url' })).rejects.toThrow('DATABASE_URL');
  });
});

describe('shutdown with an unresponsive Postgres', () => {
  // A local TCP server that accepts connections and never answers: postgres.js sends the
  // startup message and waits. Deterministic, unlike a blackhole IP that depends on routing.
  const SHUTDOWN_BUDGET_MS = 3000;
  let silentServer: Server;
  const sockets = new Set<Socket>();
  let silentDatabaseUrl: string;

  beforeAll(async () => {
    silentServer = createServer((socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
    });
    await new Promise<void>((resolve) => silentServer.listen(0, '127.0.0.1', resolve));
    const address = silentServer.address();
    if (address === null || typeof address === 'string') {
      throw new Error('silent server has no TCP address');
    }
    silentDatabaseUrl = `postgres://toyshop:toyshop@127.0.0.1:${address.port}/toyshop`;
  });

  afterAll(async () => {
    for (const socket of sockets) {
      socket.destroy();
    }
    await new Promise<void>((resolve) =>
      silentServer.close(() => {
        resolve();
      }),
    );
  });

  it('reports db error and app.close() finishes quickly', async () => {
    const app = await startAppWithEnv({ DATABASE_URL: silentDatabaseUrl });

    const res = await request(app.getHttpServer()).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', db: 'error', redis: 'ok' });

    const startedAt = Date.now();
    const outcome = await Promise.race([
      app.close().then(() => 'closed' as const),
      new Promise<'timed out'>((resolve) =>
        setTimeout(() => {
          resolve('timed out');
        }, SHUTDOWN_BUDGET_MS),
      ),
    ]);
    const elapsedMs = Date.now() - startedAt;

    expect(outcome, `app.close() did not finish within ${SHUTDOWN_BUDGET_MS} ms`).toBe('closed');
    expect(elapsedMs).toBeLessThan(SHUTDOWN_BUDGET_MS);
  }, 10_000);
});

describe('health with a Redis that stopped answering', () => {
  // `CLIENT PAUSE ... ALL` keeps connections open but stops serving commands: a hung Redis.
  const PAUSE_MS = 3000;
  const HUNG_RESPONSE_MS = 1500;
  let app: HttpApp;
  let probeRedis: Redis;

  beforeAll(async () => {
    probeRedis = new Redis(REDIS_URL);
    app = await createApp(AppModule);
    await app.init();
  }, APP_BOOT_TIMEOUT_MS);

  afterEach(async () => {
    await probeRedis.call('CLIENT', 'UNPAUSE');
  });

  afterAll(async () => {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
    await app?.close();
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- unset when beforeAll failed
    probeRedis?.disconnect();
  });

  it(
    'returns 503 with redis error within the time budget',
    async () => {
      // Warm up: the app's Redis connection is established and healthy before the pause.
      await request(app.getHttpServer()).get('/api/health').expect(200);

      await probeRedis.call('CLIENT', 'PAUSE', String(PAUSE_MS), 'ALL');
      try {
        const startedAt = Date.now();
        const res = await request(app.getHttpServer()).get('/api/health');
        const elapsedMs = Date.now() - startedAt;

        expect(res.status).toBe(503);
        expect(res.body).toEqual({ status: 'error', db: 'ok', redis: 'error' });
        expect(elapsedMs).toBeLessThan(HUNG_RESPONSE_MS);
      } finally {
        await probeRedis.call('CLIENT', 'UNPAUSE');
      }
    },
    DEGRADED_TEST_TIMEOUT_MS,
  );
});
