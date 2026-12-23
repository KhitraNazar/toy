import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';

// Next 16 ignores `metadata`/`generateMetadata` in `not-found.tsx`, so the 404 title is set by the route that
// triggers it. Metadata resolves before the page throws `notFound()`.
export async function generateMetadata({
  params,
}: PageProps<'/[locale]/[...rest]'>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'notFound' });
  return { title: t('title') };
}

// Unknown paths under a locale (e.g. `/uk/foo`, or `/de` redirected to `/uk/de`) get the localized 404.
export default function CatchAllPage() {
  notFound();
}
