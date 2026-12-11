import type { MetadataRoute } from 'next'
import { siteConfig } from '@/lib/site'

export const dynamic = 'force-static'

const pages = ['', '/demo', '/privacy', '/terms']

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.flatMap(path => (['en', 'fr'] as const).map(locale => ({
    url: `${siteConfig.url}/${locale}${path}`,
    changeFrequency: 'monthly' as const,
    priority: path ? 0.6 : 1,
    alternates: { languages: { en: `${siteConfig.url}/en${path}`, fr: `${siteConfig.url}/fr${path}` } },
  })))
}
