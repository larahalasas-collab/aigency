import createNextIntlPlugin from 'next-intl/plugin';

/**
 * Factory i18n bundle — next.config wired to next-intl.
 * createNextIntlPlugin points at the request config so next-intl can load
 * messages; without this wrapper the build fails with "Couldn't find next-intl
 * config file." `output: 'standalone'` is required for the factory's container.
 */
const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
};

export default withNextIntl(nextConfig);
