import type { MetadataRoute } from 'next';
import { listForSitemap } from '@/lib/posts';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const posts = await listForSitemap().catch(() => []);
  return [
    ...['', '/dogs', '/help', '/post?kind=lost', '/post?kind=found', '/contact', '/privacy'].map((path) => ({
      url: `${base}${path}`,
    })),
    ...posts.map(({ id, createdAt }) => ({ url: `${base}/dogs/${id}`, lastModified: createdAt })),
  ];
}
