import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Everything except Next/Vercel internals and files with an extension. The storefront has no `/api` routes,
  // so paths like `/apiary` must get a locale too.
  matcher: '/((?!_next|_vercel|.*\\..*).*)',
};
