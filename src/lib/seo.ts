import type { Metadata } from 'next';

/**
 * SEO metadata helper — factory seo bundle. Use in a page/layout:
 *   export const metadata = buildMetadata({ title: 'Listings' });
 */
const SITE_NAME = 'AI Gency';

export function siteUrl(): string {
  return process.env.APP_URL || 'http://localhost:3000';
}

export function buildMetadata(opts: { title?: string; description?: string } = {}): Metadata {
  const title = opts.title ? `${opts.title} · ${SITE_NAME}` : SITE_NAME;
  const description = opts.description || `${SITE_NAME}`;
  return {
    metadataBase: new URL(siteUrl()),
    title,
    description,
    openGraph: { title, description, siteName: SITE_NAME, type: 'website', url: siteUrl() },
    twitter: { card: 'summary_large_image', title, description },
  };
}
