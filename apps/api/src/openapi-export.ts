import 'reflect-metadata';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createApp } from './app.factory.js';
import { AppModule } from './app.module.js';
import { buildOpenApiDocument } from './common/openapi/openapi.js';

// Writes the OpenAPI document to a file without starting the HTTP server (T07 `api:generate`, CI).
// The app is built by the same `createApp` as `main.ts`, so the document matches `GET /api/openapi.json`.
// Usage: node dist/openapi-export.js [output path, default: openapi.json in the current directory].
const output = resolve(process.argv[2] ?? 'openapi.json');

const app = await createApp(AppModule);
try {
  await app.init();
  const document = buildOpenApiDocument(app);
  await writeFile(output, `${JSON.stringify(document, null, 2)}\n`);
  console.log(`OpenAPI document written to ${output}`);
} finally {
  await app.close();
}
