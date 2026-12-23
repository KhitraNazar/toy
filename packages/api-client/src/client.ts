import createClient, { type Client } from 'openapi-fetch';
import type { paths } from './generated/schema.js';

export type ApiClient = Client<paths>;

export interface ApiClientOptions {
  /** API origin without the `/api` prefix, e.g. `http://localhost:4000`. Paths already include `/api`. */
  baseUrl: string;
  /** Custom fetch (tests, SSR). Defaults to the global `fetch`. */
  fetch?: (input: Request) => Promise<Response>;
}

/** Typed HTTP client for the Toy Shop API, generated from its OpenAPI document (ADR-0010). */
export function createApiClient({ baseUrl, fetch }: ApiClientOptions): ApiClient {
  return createClient<paths>(fetch ? { baseUrl, fetch } : { baseUrl });
}
