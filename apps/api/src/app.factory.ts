import { type INestApplication, Module, type Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { setupOpenApi } from './common/openapi/openapi.js';
import { ConfigModule, type RawEnv } from './config/config.module.js';

export interface CreateAppOptions {
  /** Raw env to validate instead of `process.env` (tests). `process.env` is never modified. */
  env?: RawEnv;
}

/** Root of every app: global config plus the given feature root module. */
@Module({})
class AppHostModule {}

/** Builds the Nest app with settings shared by `main.ts` and e2e tests. */
export async function createApp(
  rootModule: Type<unknown>,
  options: CreateAppOptions = {},
): Promise<INestApplication> {
  // abortOnError: false rethrows boot errors (e.g. invalid env) instead of `process.abort()`,
  // so the process exits with a readable message and tests get a rejected promise.
  const app = await NestFactory.create(
    {
      module: AppHostModule,
      imports: [ConfigModule.forRoot(options.env ?? process.env), rootModule],
    },
    { abortOnError: false },
  );
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new AllExceptionsFilter());
  // After setGlobalPrefix: document paths and the document URL itself both use `/api`.
  setupOpenApi(app);
  app.enableShutdownHooks();
  return app;
}
