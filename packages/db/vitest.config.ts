import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Load the root `.env` (if present) before workers start, so tests see DATABASE_URL.
// Inlined instead of importing `./load-env`: Vite's native config loader rejects
// extensionless relative imports. Existing env vars win (loadEnvFile does not override).
const rootEnv = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}

export default defineConfig({
  test: {
    globalSetup: ['./vitest.global-setup.ts'],
  },
});
