import type { Metadata } from 'next'
import { siteConfig } from '@/lib/site'

/**
 * One place for per-page metadata: a unique title and description, the page's
 * own canonical, its other-language twin, and Open Graph and Twitter cards.
 * The sharing image comes from app/opengraph-image.png and app/twitter-image.png.
 */
export function pageMetadata({ locale, path, title, description, noindex = false }: {
  locale: 'en' | 'fr'
  /** The route after the locale, e.g. '/demo'; '' for the home page. */
  path: string
  title: string
  description: string
  noindex?: boolean
}): Metadata {
  const full = `${title} · ${siteConfig.name}`
  const url = `/${locale}${path}`
  return {
    title: { absolute: full },
    description,
    alternates: {
      canonical: url,
      languages: { en: `/en${path}`, fr: `/fr${path}`, 'x-default': `/en${path}` },
    },
    openGraph: {
      title: full,
      description,
      type: 'website',
      url,
      siteName: siteConfig.name,
      locale: locale === 'fr' ? 'fr_FR' : 'en_GB',
    },
    twitter: { card: 'summary_large_image', title: full, description },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  }
}
