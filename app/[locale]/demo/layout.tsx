import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import enMessages from '@/messages/en.json'
import frMessages from '@/messages/fr.json'

export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const locale = params.locale === 'fr' ? 'fr' : 'en'
  const page = (locale === 'fr' ? frMessages : enMessages).seo.pages.demo
  return pageMetadata({ locale, path: '/demo', title: page.title, description: page.description, noindex: false })
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
