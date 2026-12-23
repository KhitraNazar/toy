import { Suspense } from 'react';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Button } from '@toy-shop/ui';
import { ApiStatus, ApiStatusFallback } from '@/components/api-status';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- migrating to next/root-params is a separate change (see specs/000-scaffold/notes.md, T11)
  setRequestLocale(locale);
  const t = await getTranslations('home');

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-start gap-6 px-4 py-16">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('title')}</h1>
      <dl className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">{t('apiStatus.label')}</dt>
        <dd aria-live="polite">
          <Suspense fallback={<ApiStatusFallback />}>
            <ApiStatus />
          </Suspense>
        </dd>
      </dl>
      <Button asChild variant="outline">
        <Link href="/">{t('refresh')}</Link>
      </Button>
    </main>
  );
}
