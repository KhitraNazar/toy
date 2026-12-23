import 'reflect-metadata';
import { readFile } from 'node:fs/promises';
import type { INestApplication } from '@nestjs/common';
import { healthResponseSchema } from '@toy-shop/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.factory.js';
import { AppModule } from '../src/app.module.js';

// The contract is checked through the published document only, not through the library that builds it
// (ADR-0010). `packages/api-client` is generated from this document (T07), and CI checks that
// regeneration gives no diff (T12), so the document must be deterministic.

const APP_BOOT_TIMEOUT_MS = 10_000;
const OPENAPI_PATH = '/api/openapi.json';
// The committed snapshot `packages/api-client` is generated from (T07).
const COMMITTED_OPENAPI_URL = new URL('../../../packages/api-client/openapi.json', import.meta.url);

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asObject(value: unknown, where: string): JsonObject {
  if (!isObject(value)) {
    throw new Error(`Expected an object at ${where}, got ${JSON.stringify(value)}`);
  }
  return value;
}

/** Follows local `$ref`s (`#/components/schemas/...`) until it reaches an inline schema. */
function resolveSchema(doc: JsonObject, schema: unknown, where: string): JsonObject {
  let current = asObject(schema, where);
  const seen = new Set<string>();
  while (typeof current.$ref === 'string') {
    const ref = current.$ref;
    if (!ref.startsWith('#/')) {
      throw new Error(`Only local $ref is supported, got ${ref} at ${where}`);
    }
    if (seen.has(ref)) {
      throw new Error(`Circular $ref ${ref} at ${where}`);
    }
    seen.add(ref);
    let target: unknown = doc;
    for (const segment of ref.slice(2).split('/')) {
      const key = segment.replace(/~1/g, '/').replace(/~0/g, '~');
      target = asObject(target, ref)[key];
    }
    current = asObject(target, ref);
  }
  return current;
}

/** Returns the resolved JSON schema of `application/json` content for a response status. */
function jsonResponseSchema(doc: JsonObject, operation: JsonObject, status: string): JsonObject {
  const responses = asObject(operation.responses, 'responses');
  const response = resolveSchema(doc, responses[status], `responses.${status}`);
  const content = asObject(response.content, `responses.${status}.content`);
  const json = asObject(
    content['application/json'],
    `responses.${status}.content.application/json`,
  );
  return resolveSchema(doc, json.schema, `responses.${status}.content.application/json.schema`);
}

/** Asserts the JSON schema describes exactly the shape of `healthResponseSchema`. */
function expectHealthShape(doc: JsonObject, schema: JsonObject): void {
  // Expected fields and enum values come from the zod source of truth, not from a hardcoded copy.
  const shape = healthResponseSchema.shape;
  const fields = Object.keys(shape).sort();

  expect(schema.type).toBe('object');
  const properties = asObject(schema.properties, 'properties');
  expect(Object.keys(properties).sort()).toEqual(fields);

  for (const field of fields) {
    const property = resolveSchema(doc, properties[field], `properties.${field}`);
    const expectedEnum = shape[field as keyof typeof shape].options;
    expect(property.enum, `enum of ${field}`).toEqual(expectedEnum);
  }

  expect(Array.isArray(schema.required)).toBe(true);
  expect([...(schema.required as unknown[])].sort()).toEqual(fields);
}

describe('GET /api/openapi.json (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp(AppModule);
    await app.init();
  }, APP_BOOT_TIMEOUT_MS);

  afterAll(async () => {
    await app.close();
  });

  async function fetchDocument(): Promise<{ doc: JsonObject; text: string }> {
    const res = await request(app.getHttpServer()).get(OPENAPI_PATH);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    return { doc: asObject(res.body, 'document root'), text: res.text };
  }

  it('serves an OpenAPI 3.x JSON document with a title', async () => {
    const { doc } = await fetchDocument();

    expect(typeof doc.openapi).toBe('string');
    expect(doc.openapi as string).toMatch(/^3\./);

    const info = asObject(doc.info, 'info');
    expect(typeof info.title).toBe('string');
    expect((info.title as string).trim()).not.toBe('');
  });

  it('has no empty info.contact, servers or tags (absent or non-empty)', async () => {
    const { doc } = await fetchDocument();

    const info = asObject(doc.info, 'info');
    if ('contact' in info) {
      expect(Object.keys(asObject(info.contact, 'info.contact')), 'info.contact').not.toHaveLength(
        0,
      );
    }
    for (const key of ['servers', 'tags'] as const) {
      if (key in doc) {
        expect(Array.isArray(doc[key]), key).toBe(true);
        expect(doc[key] as unknown[], key).not.toHaveLength(0);
      }
    }
  });

  it('matches the committed packages/api-client/openapi.json', async () => {
    const { doc } = await fetchDocument();
    const committed: unknown = JSON.parse(await readFile(COMMITTED_OPENAPI_URL, 'utf8'));

    expect(
      doc,
      'packages/api-client/openapi.json is out of date: run `pnpm api:generate` and commit the result',
    ).toEqual(committed);
  });

  it('describes GET /api/health', async () => {
    const { doc } = await fetchDocument();

    const paths = asObject(doc.paths, 'paths');
    const health = asObject(paths['/api/health'], 'paths./api/health');
    expect(isObject(health.get)).toBe(true);
  });

  it('describes 200 and 503 health responses with the healthResponseSchema shape', async () => {
    const { doc } = await fetchDocument();

    const paths = asObject(doc.paths, 'paths');
    const operation = asObject(
      asObject(paths['/api/health'], 'paths./api/health').get,
      'paths./api/health.get',
    );
    const responses = asObject(operation.responses, 'responses');
    expect(Object.keys(responses)).toEqual(expect.arrayContaining(['200', '503']));

    expectHealthShape(doc, jsonResponseSchema(doc, operation, '200'));
    // 503 carries the same body with status "error" (see health.e2e-spec.ts).
    expectHealthShape(doc, jsonResponseSchema(doc, operation, '503'));
  });

  it.each([
    '/api/openapi',
    '/api/openapi-yaml',
    '/api/openapi.yaml',
    '/api/openapi/swagger-ui-init.js',
  ])('does not serve Swagger UI or YAML: %s returns 404', async (path) => {
    const res = await request(app.getHttpServer()).get(path);

    expect(res.status).toBe(404);
  });

  it('does not list /api/openapi.json itself in paths', async () => {
    const { doc } = await fetchDocument();

    const paths = asObject(doc.paths, 'paths');
    expect(Object.keys(paths)).not.toContain(OPENAPI_PATH);
    expect(Object.keys(paths)).not.toContain('/openapi.json');
  });
});

// Separate apps on purpose: a single app may cache the document, which would hide non-determinism
// (timestamps, random ids, map ordering) between builds, i.e. between `api:generate` runs (T12).
describe('OpenAPI document determinism (e2e)', () => {
  it(
    'is identical across two independently created apps',
    async () => {
      const apps: INestApplication[] = [];
      try {
        const texts: string[] = [];
        for (let i = 0; i < 2; i += 1) {
          const app = await createApp(AppModule);
          apps.push(app);
          await app.init();
          const res = await request(app.getHttpServer()).get(OPENAPI_PATH);
          expect(res.status).toBe(200);
          texts.push(JSON.stringify(res.body));
        }

        expect(texts[1]).toBe(texts[0]);
      } finally {
        await Promise.all(apps.map((app) => app.close()));
      }
    },
    APP_BOOT_TIMEOUT_MS * 2,
  );
});
