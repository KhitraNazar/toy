import { hasLocale, type Messages } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

// eslint-disable-next-line @typescript-eslint/no-deprecated -- migrating to next/root-params is a separate change (see specs/000-scaffold/notes.md, T11)
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    // A template-literal import is untyped; every catalog has the shape of `uk.json` (see global.d.ts).
    messages: ((await import(`../../messages/${locale}.json`)) as { default: Messages }).default,
  };
});
