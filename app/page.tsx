'use client'

import { useEffect } from 'react'
import { locales, defaultLocale, type Locale } from '@/lib/i18n'
import BasicFooter from '@/components/BasicFooter'

export default function RootRedirect() {
  useEffect(() => {
    let locale: string = defaultLocale
    try {
      const stored = localStorage.getItem('locale')
      if (stored && locales.includes(stored as Locale)) locale = stored
    } catch { /* ignore */ }
    if (!locale) {
      const lang = navigator.language || navigator.languages?.[0] || 'en'
      const code = lang.split('-')[0]
      if (locales.includes(code as Locale)) locale = code
    }
    window.location.replace('/' + locale)
  }, [])

  // Shown for a moment before the redirect, and to anyone without JavaScript.
  return (
    <div className="pl-page flex min-h-screen flex-col" style={{ backgroundAttachment: 'scroll' }}>
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="m-0 font-display text-3xl font-bold">Covered</h1>
        <p className="m-0 flex gap-6 text-lg">
          <a href="/en" className="font-semibold underline underline-offset-4">English</a>
          <a href="/fr" lang="fr" hrefLang="fr" className="font-semibold underline underline-offset-4">Français</a>
        </p>
      </main>
      <BasicFooter />
    </div>
  )
}
