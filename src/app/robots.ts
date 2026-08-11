import type { MetadataRoute } from 'next';

/** robots.txt — factory seo bundle. */
export default function robots(): MetadataRoute.Robots {
  const base = process.env.APP_URL || 'http://localhost:3000';
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${base}/sitemap.xml`,
  };
}
