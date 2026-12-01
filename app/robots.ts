import type { MetadataRoute } from 'next'
import { isIndexable, siteConfig } from '@/lib/site'

export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/auth/', '/en/calendar/', '/fr/calendar/', '/en/settings/', '/fr/settings/'] },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  }
}
