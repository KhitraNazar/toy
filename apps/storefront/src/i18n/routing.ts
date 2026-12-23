import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['uk', 'en'],
  defaultLocale: 'uk',
  // `/` always goes to the default locale; Accept-Language and the locale cookie are ignored (spec 000, e2e).
  localeDetection: false,
});
