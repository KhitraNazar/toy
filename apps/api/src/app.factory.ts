import type { INestApplication, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

/** Builds the Nest app with settings shared by `main.ts` and e2e tests. */
export async function createApp(rootModule: Type<unknown>): Promise<INestApplication> {
  const app = await NestFactory.create(rootModule);
  app.setGlobalPrefix('api');
  return app;
}
