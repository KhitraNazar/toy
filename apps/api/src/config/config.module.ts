import { type DynamicModule, Module } from '@nestjs/common';
import { ConfigService, ENV } from './config.service.js';
import { parseEnv } from './env.js';

export type RawEnv = Record<string, string | undefined>;

/**
 * Global config. Registered once by `createApp`, which passes the raw env source
 * (`process.env` in production, an explicit object in tests). The env is parsed once,
 * while the app is created; an invalid env rejects `createApp` with an error naming the variable.
 */
@Module({})
export class ConfigModule {
  static forRoot(raw: RawEnv): DynamicModule {
    return {
      module: ConfigModule,
      global: true,
      providers: [{ provide: ENV, useFactory: () => parseEnv(raw) }, ConfigService],
      exports: [ConfigService],
    };
  }
}
