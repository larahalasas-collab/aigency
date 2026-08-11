import type { MetadataRoute } from 'next';

/** sitemap.xml — factory seo bundle. Add dynamic routes as the app grows. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.APP_URL || 'http://localhost:3000';
  return [
    { url: base, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
  ];
}
