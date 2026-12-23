import 'server-only';
import { createApiClient, type ApiClient } from '@toy-shop/api-client';
import { getServerEnv } from '@/config/env';

/** Server-side API client (ADR-0010). Frontends talk to the API only through it. */
export function getApiClient(): ApiClient {
  return createApiClient({ baseUrl: getServerEnv().API_URL });
}
