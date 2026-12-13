'use client'

import { locales, rememberLocale } from '@/lib/i18n'

/**
 * The EN | FR switch on the home page. It is a plain link so it works without
 * JavaScript; the click handler only remembers the choice for the next visit
 * to `/` (see app/page.tsx).
 */
export default function HomeLanguageLinks({ locale, label }: { locale: string; label: string }) {
  return (
    <ul aria-label={label} className="hm-seg">
      {locales.map(code => (
        <li key={code}>
          <a
            href={`/${code}`}
            lang={code}
            hrefLang={code}
            aria-current={code === locale ? 'page' : undefined}
            aria-label={code === 'en' ? 'English' : 'Français'}
            onClick={() => rememberLocale(code)}
          >
            {code.toUpperCase()}
          </a>
        </li>
      ))}
    </ul>
  )
}
