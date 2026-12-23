import { describe, expect, it } from 'vitest';
import { healthResponseSchema } from './health.js';

describe('healthResponseSchema', () => {
  it('accepts a fully healthy response', () => {
    const input = { status: 'ok', db: 'ok', redis: 'ok' };
    const result = healthResponseSchema.safeParse(input);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(input);
  });

  it('accepts a degraded response with redis down', () => {
    const input = { status: 'error', db: 'ok', redis: 'error' };
    const result = healthResponseSchema.safeParse(input);
    expect(result.success).toBe(true);
    expect(result.data).toEqual(input);
  });

  it.each(['status', 'db', 'redis'] as const)('rejects a response missing %s', (field) => {
    const { [field]: _omitted, ...input }: Record<string, string> = {
      status: 'ok',
      db: 'ok',
      redis: 'ok',
    };
    expect(healthResponseSchema.safeParse(input).success).toBe(false);
  });

  it.each(['status', 'db', 'redis'] as const)('rejects an unknown value for %s', (field) => {
    const input = { status: 'ok', db: 'ok', redis: 'ok', [field]: 'down' };
    expect(healthResponseSchema.safeParse(input).success).toBe(false);
  });

  it.each<[string, unknown]>([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'ok'],
    ['a number', 42],
    ['an array', ['ok', 'ok', 'ok']],
  ])('rejects non-object input: %s', (_label, input) => {
    expect(healthResponseSchema.safeParse(input).success).toBe(false);
  });
});
