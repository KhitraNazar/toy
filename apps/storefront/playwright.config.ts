import { defineConfig, devices } from '@playwright/test';
import { MOCK_API_PORT, MOCK_API_URL } from './e2e/mock-api';

const PORT = 3000;
const baseURL = `http://localhost:${PORT}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Stand-in for the API, so the health status is deterministic and switchable per test.
      command: 'node e2e/mock-api-server.ts',
      port: MOCK_API_PORT,
      env: { MOCK_API_PORT: String(MOCK_API_PORT) },
      reuseExistingServer: false,
      timeout: 10_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
    {
      // Production build: same code as in deployment, no dev-only compilation delays or overlays.
      command: 'pnpm build && pnpm start',
      // Wait for the port, not a URL: readiness must not depend on any route's status code.
      port: PORT,
      env: { API_URL: MOCK_API_URL, NEXT_TELEMETRY_DISABLED: '1' },
      // Never reuse: a running dev server would talk to a different API_URL, not to the mock.
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'pipe',
      stderr: 'pipe',
    },
  ],
});
