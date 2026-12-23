import { defineConfig, devices } from '@playwright/test';

const PORT = 3001;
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
  webServer: {
    // Production build: same code as in deployment, no dev-only compilation delays or overlays.
    command: 'pnpm build && pnpm start',
    // Wait for the port, not a URL: readiness must not depend on any route's status code.
    port: PORT,
    env: { NEXT_TELEMETRY_DISABLED: '1' },
    // Never reuse: always test a fresh production build, not whatever runs on the port.
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
