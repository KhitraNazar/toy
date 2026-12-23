import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('cms');
  return { title: t('title') };
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="uk">
      <body className="min-h-dvh bg-background text-foreground antialiased">
        {/* No Client Component uses translations yet: don't ship the whole catalogue to the browser.
            When one appears, pass only its namespace (e.g. `pick(messages, 'products')`). */}
        <NextIntlClientProvider messages={null}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
