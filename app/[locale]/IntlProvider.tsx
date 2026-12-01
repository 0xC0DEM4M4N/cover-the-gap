'use client'

import { useParams } from 'next/navigation'
import { NextIntlClientProvider } from 'next-intl'
import enMessages from '@/messages/en.json'
import frMessages from '@/messages/fr.json'

const allMessages: Record<string, Record<string, unknown>> = {
  en: enMessages,
  fr: frMessages,
}

export default function IntlProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useParams()
  const msgs = allMessages[locale as string] || allMessages.en

  return (
    <NextIntlClientProvider locale={locale as string} messages={msgs} timeZone={locale === "fr" ? "Europe/Paris" : "Europe/London"}>
      {children}
    </NextIntlClientProvider>
  )
}
