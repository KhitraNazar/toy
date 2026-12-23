import { describe, expect, it } from 'vitest';

import { cn } from './utils.js';

describe('cn', () => {
  it('joins class names with a single space', () => {
    expect(cn('flex', 'items-center')).toBe('flex items-center');
  });

  it('keeps the last of conflicting tailwind classes', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('text-sm text-red-500', 'text-lg')).toBe('text-red-500 text-lg');
  });

  it('ignores falsy values', () => {
    expect(cn('a', false, null, undefined, 0, '', 'b')).toBe('a b');
  });

  it('supports conditional objects and arrays', () => {
    expect(cn({ active: true, hidden: false }, ['p-2', ['m-1']])).toBe('active p-2 m-1');
  });

  it('returns an empty string when nothing is passed', () => {
    expect(cn()).toBe('');
  });
});
