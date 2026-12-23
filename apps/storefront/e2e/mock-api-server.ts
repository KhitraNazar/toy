/**
 * Minimal stand-in for the Toy Shop API used by the storefront e2e tests.
 * `GET /api/health` answers according to the current state, `POST /__mock/state` switches it:
 * body `{ "health": "ok" | "error" }`. Run with `node e2e/mock-api-server.ts` (Node 24 strips types).
 */
import { createServer } from 'node:http';

type HealthState = 'ok' | 'error';

const port = Number(process.env.MOCK_API_PORT ?? 4555);
let health: HealthState = 'ok';

const responses: Record<HealthState, { status: number; body: unknown }> = {
  ok: { status: 200, body: { status: 'ok', db: 'ok', redis: 'ok' } },
  error: { status: 503, body: { status: 'error', db: 'ok', redis: 'error' } },
};

function isHealthState(value: unknown): value is HealthState {
  return value === 'ok' || value === 'error';
}

const server = createServer((req, res) => {
  const send = (status: number, body: unknown) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };
  const path = new URL(req.url ?? '/', 'http://localhost').pathname;

  if (req.method === 'GET' && path === '/api/health') {
    const { status, body } = responses[health];
    send(status, body);
    return;
  }

  if (req.method === 'POST' && path === '/__mock/state') {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        const parsed: unknown = JSON.parse(raw);
        const next =
          typeof parsed === 'object' && parsed !== null && 'health' in parsed
            ? parsed.health
            : undefined;
        if (!isHealthState(next)) {
          send(400, { error: { code: 'BAD_REQUEST', message: 'health must be "ok" or "error"' } });
          return;
        }
        health = next;
        send(200, { health });
      } catch {
        send(400, { error: { code: 'BAD_REQUEST', message: 'invalid JSON' } });
      }
    });
    return;
  }

  send(404, { error: { code: 'NOT_FOUND', message: `${String(req.method)} ${path}` } });
});

server.listen(port, () => {
  console.log(`mock api listening on http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
