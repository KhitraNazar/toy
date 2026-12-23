import { defineConfig } from 'drizzle-kit';
import { loadRootEnv, requireDatabaseUrl } from './load-env.js';

loadRootEnv();

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema/index.ts',
  out: './migrations',
  dbCredentials: {
    url: requireDatabaseUrl(),
  },
});
