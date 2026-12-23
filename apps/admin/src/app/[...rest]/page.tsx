import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';

// Next 16 ignores `metadata`/`generateMetadata` in `not-found.tsx`, so the 404 title is set by the route that
// triggers it. Metadata resolves before the page throws `notFound()`.
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('notFound');
  return { title: t('title') };
}

// Unknown paths (e.g. `/nope`) get the Ukrainian 404 from `not-found.tsx`.
export default function CatchAllPage() {
  notFound();
}
