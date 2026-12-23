import { getTranslations } from 'next-intl/server';
import { NotFoundContent } from '@/components/not-found-content';
import { routing } from '@/i18n/routing';

// Requests outside `/[locale]` (not matched by the proxy) have no locale: render the default one.
export default async function GlobalNotFound() {
  const locale = routing.defaultLocale;
  const t = await getTranslations({ locale, namespace: 'notFound' });

  return (
    <html lang={locale}>
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <NotFoundContent
          title={t('title')}
          description={t('description')}
          backHome={t('backHome')}
          homeHref={`/${locale}`}
        />
      </body>
    </html>
  );
}
