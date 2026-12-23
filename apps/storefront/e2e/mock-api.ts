import type { APIRequestContext } from '@playwright/test';

export const MOCK_API_PORT = 4555;
export const MOCK_API_URL = `http://localhost:${MOCK_API_PORT}`;

export type MockHealthState = 'ok' | 'error';

/** Switches the mock `GET /api/health`: `ok` → 200, `error` → 503 (see `mock-api-server.ts`). */
export async function setMockHealth(
  request: APIRequestContext,
  health: MockHealthState,
): Promise<void> {
  const response = await request.post(`${MOCK_API_URL}/__mock/state`, { data: { health } });
  if (!response.ok()) {
    throw new Error(
      `mock api refused state ${health}: ${response.status()} ${await response.text()}`,
    );
  }
}
