import 'server-only';
import { getApiClient } from './api';

export type ApiHealthState = 'ok' | 'error';

const HEALTH_TIMEOUT_MS = 2_000;

/** `ok` only for 200 with `status: "ok"`; 503, network errors and timeouts are `error`. */
export async function getApiHealth(): Promise<ApiHealthState> {
  try {
    const { data, response } = await getApiClient().GET('/api/health', {
      cache: 'no-store',
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    return response.status === 200 && data?.status === 'ok' ? 'ok' : 'error';
  } catch {
    return 'error';
  }
}
