import { Inject, Injectable } from '@nestjs/common';
import type { DbHandle } from '@toy-shop/db';
import type { HealthResponse } from '@toy-shop/shared';
import { sql } from 'drizzle-orm';
import type { Redis } from 'ioredis';
import { DB } from '../../infra/database/database.module.js';
import { REDIS } from '../../infra/redis/redis.module.js';

type CheckStatus = HealthResponse['db'];

/** Per-dependency budget: a degraded dependency must not make health hang. */
const CHECK_TIMEOUT_MS = 1000;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Timed out after ${ms} ms`));
        }, ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function check(probe: () => Promise<unknown>): Promise<CheckStatus> {
  try {
    await withTimeout(probe(), CHECK_TIMEOUT_MS);
    return 'ok';
  } catch {
    return 'error';
  }
}

@Injectable()
export class HealthService {
  constructor(
    @Inject(DB) private readonly db: DbHandle,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async check(): Promise<HealthResponse> {
    const [db, redis] = await Promise.all([
      check(() => this.db.db.execute(sql`select 1`)),
      check(() => this.redis.ping()),
    ]);
    const status: CheckStatus = db === 'ok' && redis === 'ok' ? 'ok' : 'error';
    return { status, db, redis };
  }
}
