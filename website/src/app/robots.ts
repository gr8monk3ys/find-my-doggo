import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/manage/', '/talk/', '/review/', '/post/sent/'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
