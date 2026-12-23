import { describe, expect, it } from 'vitest';
import { parseEnv } from './env.js';

const valid = {
  DATABASE_URL: 'postgres://toyshop:toyshop@localhost:5432/toyshop',
  REDIS_URL: 'redis://localhost:6379',
  API_PORT: '4000',
};

describe('parseEnv', () => {
  it('accepts a valid env and returns API_PORT as a number', () => {
    const env = parseEnv(valid);

    expect(env).toMatchObject({
      DATABASE_URL: valid.DATABASE_URL,
      REDIS_URL: valid.REDIS_URL,
      API_PORT: 4000,
    });
    expect(typeof env.API_PORT).toBe('number');
  });

  it('ignores variables it does not require yet', () => {
    expect(() =>
      parseEnv({ ...valid, TELEGRAM_BOT_TOKEN: '', SESSION_SECRET: undefined }),
    ).not.toThrow();
  });

  it.each(['DATABASE_URL', 'REDIS_URL'] as const)(
    'throws naming %s when it is missing',
    (name) => {
      const raw: Record<string, string | undefined> = { ...valid };
      delete raw[name];

      expect(() => parseEnv(raw)).toThrow(name);
    },
  );

  it.each(['DATABASE_URL', 'REDIS_URL'] as const)(
    'throws naming %s when it is empty',
    (name) => {
      expect(() => parseEnv({ ...valid, [name]: '' })).toThrow(name);
    },
  );

  it.each(['DATABASE_URL', 'REDIS_URL'] as const)(
    'throws naming %s when it is not a valid URL',
    (name) => {
      expect(() => parseEnv({ ...valid, [name]: 'not a url' })).toThrow(name);
    },
  );

  it.each(['abc', '40.5', '-1', '0', '65536', ''])(
    'throws naming API_PORT when it is %j',
    (port) => {
      expect(() => parseEnv({ ...valid, API_PORT: port })).toThrow('API_PORT');
    },
  );

  it('throws naming API_PORT when it is missing', () => {
    const { API_PORT: _omit, ...rest } = valid;
    expect(() => parseEnv(rest)).toThrow('API_PORT');
  });

  it('accepts the port boundaries 1 and 65535', () => {
    expect(parseEnv({ ...valid, API_PORT: '1' }).API_PORT).toBe(1);
    expect(parseEnv({ ...valid, API_PORT: '65535' }).API_PORT).toBe(65535);
  });

  it('names every missing variable in one error', () => {
    expect(() => parseEnv({ API_PORT: '4000' })).toThrow(
      /DATABASE_URL[\s\S]*REDIS_URL|REDIS_URL[\s\S]*DATABASE_URL/,
    );
  });
});
