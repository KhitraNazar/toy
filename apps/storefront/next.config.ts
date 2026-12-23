import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Project agent rules live in the root CLAUDE.md; stop `next dev` from (re)creating AGENTS.md here.
  agentRules: false,
  // Also stop the upgrade-reminder workflow from writing AGENTS.md during `next dev`/`next build`.
  experimental: {
    agentUpgrade: false,
  },
};

export default withNextIntl(nextConfig);
