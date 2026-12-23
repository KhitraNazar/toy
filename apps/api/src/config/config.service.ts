import { Inject, Injectable } from '@nestjs/common';
import type { Env } from './env.js';

export const ENV = Symbol('ENV');

/** Read-only access to the validated environment. */
@Injectable()
export class ConfigService {
  constructor(@Inject(ENV) private readonly env: Env) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.env[key];
  }
}
