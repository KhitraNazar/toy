import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT_ENV = fileURLToPath(new URL('../../.env', import.meta.url));

/**
 * Loads the monorepo root `.env` if it exists. Variables already set in the environment
 * win (Node's `loadEnvFile` does not override them), so CI can pass `DATABASE_URL` directly.
 */
export function loadRootEnv(): void {
  if (existsSync(ROOT_ENV)) {
    process.loadEnvFile(ROOT_ENV);
  }
}

export function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set (export it or add it to the root .env)');
  }
  return url;
}
