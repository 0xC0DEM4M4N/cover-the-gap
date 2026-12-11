import type { Metadata } from 'next'
import LegalPage from '@/components/LegalPage'
import { legalDocs } from '@/lib/legal/content'
import { pageMetadata } from '@/lib/seo'

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const locale = params.locale === 'fr' ? 'fr' : 'en'
  const doc = legalDocs.privacy[locale]
  return pageMetadata({ locale, path: '/privacy', title: doc.title, description: doc.description })
}

export default function Page({ params }: { params: { locale: string } }) {
  return <LegalPage kind="privacy" locale={params.locale === 'fr' ? 'fr' : 'en'} />
}
