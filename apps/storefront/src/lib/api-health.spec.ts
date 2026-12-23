import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getApiHealth } from './api-health';

const API_URL = 'http://api.test';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

type FetchImpl = (input: Request) => Promise<Response>;

function stubFetch(impl: FetchImpl) {
  const fetchMock = vi.fn<FetchImpl>(impl);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('getApiHealth', () => {
  beforeEach(() => {
    vi.stubEnv('API_URL', API_URL);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('returns ok for 200 with status "ok" and calls GET /api/health on API_URL', async () => {
    const fetchMock = stubFetch(() =>
      Promise.resolve(jsonResponse(200, { status: 'ok', db: 'ok', redis: 'ok' })),
    );

    await expect(getApiHealth()).resolves.toBe('ok');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const request = fetchMock.mock.calls[0]?.[0];
    expect(request?.method).toBe('GET');
    expect(request?.url).toBe(`${API_URL}/api/health`);
  });

  it('returns error for 503', async () => {
    stubFetch(() =>
      Promise.resolve(jsonResponse(503, { status: 'error', db: 'ok', redis: 'error' })),
    );

    await expect(getApiHealth()).resolves.toBe('error');
  });

  it('returns error for 200 whose body says status "error"', async () => {
    stubFetch(() =>
      Promise.resolve(jsonResponse(200, { status: 'error', db: 'error', redis: 'ok' })),
    );

    await expect(getApiHealth()).resolves.toBe('error');
  });

  it('returns error on a network failure', async () => {
    stubFetch(() => Promise.reject(new TypeError('fetch failed')));

    await expect(getApiHealth()).resolves.toBe('error');
  });

  it('returns error when the API does not answer in time', async () => {
    // Never resolves on its own; only the request's abort signal (the timeout) ends it.
    stubFetch(
      (request) =>
        new Promise<Response>((_, reject) => {
          request.signal.addEventListener(
            'abort',
            () => {
              // AbortSignal.timeout() aborts with a TimeoutError DOMException, which is an Error.
              reject(request.signal.reason as Error);
            },
            { once: true },
          );
        }),
    );

    await expect(getApiHealth()).resolves.toBe('error');
  }, 10_000);
});
