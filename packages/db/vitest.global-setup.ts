import { requireDatabaseUrl } from './load-env.js';
import { runMigrations } from './src/migrate.js';

// Integration tests run against a real Postgres; apply migrations first so a clean DB
// (local or CI) has the expected state.
export default async function setup(): Promise<void> {
  await runMigrations(requireDatabaseUrl());
}
