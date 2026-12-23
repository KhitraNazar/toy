import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

/** Served under the global prefix: `GET /api/openapi.json` (ADR-0010). */
export const OPENAPI_JSON_PATH = 'openapi.json';

/**
 * Builds the OpenAPI document from controller metadata. Response and request schemas come from zod
 * via Standard Schema (`standardSchema` in `@ApiResponse`, `schema` in param decorators): zod 4
 * exposes `~standard.jsonSchema` and `@nestjs/swagger` converts it with the `openapi-3.0` target.
 *
 * The document has no timestamps or env-dependent values, so it is identical between builds
 * (`packages/api-client` is generated from it, and CI checks it gives no diff).
 * Paths include the global prefix, so call this after `setGlobalPrefix`.
 */
export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Toy Shop API')
    .setDescription('Toy Shop HTTP API')
    .setVersion('0.0.0')
    .build();
  return SwaggerModule.createDocument(app, config);
}

/**
 * Serves the document as JSON only, without Swagger UI. The route is registered on the HTTP adapter
 * directly, so it is not a controller and does not appear in `paths`. The document is built lazily on
 * the first request (after `init`, when every module is loaded) and then cached.
 */
export function setupOpenApi(app: INestApplication): void {
  SwaggerModule.setup('openapi', app, () => buildOpenApiDocument(app), {
    ui: false,
    raw: ['json'],
    useGlobalPrefix: true,
    jsonDocumentUrl: OPENAPI_JSON_PATH,
  });
}
