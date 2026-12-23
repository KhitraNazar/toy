import { getRequestConfig } from 'next-intl/server';
import { loadMessages } from './messages';

// The CMS is Ukrainian only (ADR-0011): no i18n routing, no proxy, no `[locale]` segment.
export default getRequestConfig(async () => ({
  locale: 'uk',
  messages: await loadMessages(),
}));
