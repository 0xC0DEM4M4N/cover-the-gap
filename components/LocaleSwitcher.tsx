'use client'

import { usePathname } from 'next/navigation'
import { locales, rememberLocale, type Locale } from '@/lib/i18n'
import { useTranslations } from 'next-intl'

const localeLabels: Record<string, string> = {
  en: '🇬🇧 EN',
  fr: '🇫🇷 FR',
}

interface LocaleSwitcherProps {
  className?: string
}

function useActiveLocale() {
  const pathname = usePathname()
  const segments = pathname.split('/').filter(Boolean)
  const first = segments[0]
  if (locales.includes(first as Locale)) return first as Locale
  return 'en' as Locale
}

export default function LocaleSwitcher({ className }: LocaleSwitcherProps) {
  const activeLocale = useActiveLocale()
  const pathname = usePathname()
  const t = useTranslations('common')

  return (
    <select
      value={activeLocale}
      onChange={e => {
        const newLocale = e.target.value
        if (locales.includes(newLocale as Locale)) rememberLocale(newLocale as Locale)
        const segments = pathname.split('/').filter(Boolean)
        if (locales.includes(segments[0] as Locale)) segments[0] = newLocale
        else segments.unshift(newLocale)
        window.location.href = '/' + segments.join('/') + window.location.search + window.location.hash
      }}
      className={className || 'text-xs font-semibold bg-transparent dark:bg-white/10 border border-primary/30 dark:border-white/30 rounded-md px-2 py-1.5 text-primary dark:text-white cursor-pointer uppercase tracking-wider appearance-none'}
      aria-label={t('language')}
    >
      {locales.map(code => (
        <option key={code} value={code} className="text-black">
          {localeLabels[code] || code}
        </option>
      ))}
    </select>
  )
}
