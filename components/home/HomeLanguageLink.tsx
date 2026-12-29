'use client'

import { rememberLocale, type Locale } from '@/lib/i18n'

/**
 * The other language, in the home page menu. A plain link, so it works without
 * JavaScript; the click only remembers the choice for the next visit to `/`
 * (see app/page.tsx).
 */
export default function HomeLanguageLink({ to }: { to: Locale }) {
  const name = to === 'fr' ? 'Français' : 'English'
  return (
    <a href={`/${to}`} lang={to} hrefLang={to} className="nl lang" aria-label={name} onClick={() => rememberLocale(to)}>
      <span className="long">{name}</span><span className="short">{to.toUpperCase()}</span>
    </a>
  )
}
