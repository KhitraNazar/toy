import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadMessages } from './messages';

const catalog: unknown = JSON.parse(
  readFileSync(new URL('../../messages/uk.json', import.meta.url), 'utf8'),
);

function leafStrings(value: unknown, path = ''): Array<[string, unknown]> {
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) =>
      leafStrings(child, path ? `${path}.${key}` : key),
    );
  }
  return [[path, value]];
}

describe('admin i18n messages', () => {
  it('loadMessages() returns the uk catalog from messages/uk.json', async () => {
    await expect(loadMessages()).resolves.toEqual(catalog);
  });

  it('has the CMS stub texts required by T10', async () => {
    const messages = await loadMessages();

    expect(messages.cms.title).toBe('Toy Shop CMS');
    expect(messages.cms.description).toEqual(expect.any(String));
  });

  it('every message is a non-empty string', async () => {
    const leaves = leafStrings(await loadMessages());

    expect(leaves.length).toBeGreaterThan(0);
    for (const [key, text] of leaves) {
      expect(typeof text, key).toBe('string');
      expect(String(text).trim(), key).not.toBe('');
    }
  });
});
