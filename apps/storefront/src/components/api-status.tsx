import { getTranslations } from 'next-intl/server';
import { connection } from 'next/server';
import { cn } from '@toy-shop/ui';
import { getApiHealth } from '@/lib/api-health';

/** Live API health. Rendered per request: the status must never be baked in at build time. */
export async function ApiStatus() {
  // Opt this render into dynamic rendering (Next 16 replacement for `dynamic = 'force-dynamic'`).
  await connection();
  const [t, state] = await Promise.all([getTranslations('home.apiStatus'), getApiHealth()]);

  return (
    <span
      data-testid="api-status"
      className={cn(
        'font-medium',
        state === 'ok' ? 'text-green-700 dark:text-green-400' : 'text-destructive',
      )}
    >
      {t(state)}
    </span>
  );
}

export async function ApiStatusFallback() {
  const t = await getTranslations('home.apiStatus');
  return <span className="text-muted-foreground">{t('loading')}</span>;
}
