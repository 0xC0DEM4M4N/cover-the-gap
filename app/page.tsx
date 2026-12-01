'use client'

import { useEffect } from 'react'
import { locales, defaultLocale, type Locale } from '@/lib/i18n'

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
    window.location.replace('/' + locale + '/')
  }, [])

  return null
}
