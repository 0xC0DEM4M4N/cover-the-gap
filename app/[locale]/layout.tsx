import type { Metadata } from 'next'
import IntlProvider from './IntlProvider'
import { AuthProvider } from '@/components/AuthProvider'
import SiteFooter from '@/components/SiteFooter'
import enMessages from '@/messages/en.json'
import frMessages from '@/messages/fr.json'

const messagesByLocale: Record<string, Record<string, unknown>> = {
  en: enMessages,
  fr: frMessages,
}

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'fr' }]
}

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const msgs = messagesByLocale[params.locale] || messagesByLocale.en
  const seo = (msgs.seo || {}) as Record<string, string>
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    openGraph: {
      title: seo.ogTitle,
      description: seo.ogDescription,
      type: 'website',
      locale: params.locale === 'fr' ? 'fr_FR' : 'en_GB',
    },
  }
}

export default function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: { locale: string }
}) {
  const lang = params.locale === 'fr' ? 'fr' : 'en'
  return (
    <IntlProvider>
      {/* The root <html> is shared by both languages, so set its lang here. */}
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.lang='${lang}'` }} />
      <AuthProvider>
        {children}
        <SiteFooter />
      </AuthProvider>
    </IntlProvider>
  )
}
