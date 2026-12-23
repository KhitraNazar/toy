import type { HealthResponse } from '@toy-shop/shared';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { createApiClient } from './client.js';

const baseUrl = 'http://api.test:4000';

function stubFetch(status: number, body: unknown) {
  const requests: Request[] = [];
  const fetch = (input: Request): Promise<Response> => {
    requests.push(input);
    return Promise.resolve(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  };
  return { fetch, requests };
}

describe('createApiClient', () => {
  it('calls GET {baseUrl}/api/health and returns the parsed body as data', async () => {
    const body = { status: 'ok', db: 'ok', redis: 'ok' };
    const stub = stubFetch(200, body);
    const client = createApiClient({ baseUrl, fetch: stub.fetch });

    const { data, error, response } = await client.GET('/api/health');

    expect(stub.requests).toHaveLength(1);
    expect(stub.requests[0]?.method).toBe('GET');
    expect(stub.requests[0]?.url).toBe(`${baseUrl}/api/health`);
    expect(response.status).toBe(200);
    expect(data).toEqual(body);
    expect(error).toBeUndefined();
  });

  it('exposes a 503 body through error (openapi-fetch treats non-2xx as error)', async () => {
    const body = { status: 'error', db: 'ok', redis: 'error' };
    const stub = stubFetch(503, body);
    const client = createApiClient({ baseUrl, fetch: stub.fetch });

    const { data, error, response } = await client.GET('/api/health');

    expect(response.status).toBe(503);
    expect(error).toEqual(body);
    expect(data).toBeUndefined();
  });

  it('is typed by the generated OpenAPI paths', async () => {
    const stub = stubFetch(200, { status: 'ok', db: 'ok', redis: 'ok' });
    const client = createApiClient({ baseUrl, fetch: stub.fetch });

    const { data } = await client.GET('/api/health');
    expectTypeOf(data).toEqualTypeOf<HealthResponse | undefined>();

    // @ts-expect-error: '/api/nope' is not in the generated paths; must stay a type error.
    await client.GET('/api/nope');
  });
});
