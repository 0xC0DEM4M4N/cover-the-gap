export const locales = ['en', 'fr'] as const
export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'en'

/** Where an explicit language choice is remembered. No cookie, so no consent banner. */
export const LOCALE_STORAGE_KEY = 'locale'

export function isLocale(value: string | null | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value)
}

/**
 * The locale to use for a visitor: an explicit choice first, then the first
 * supported browser language, then the site default.
 */
export function pickLocale(stored: string | null | undefined, languages: readonly string[] = []): Locale {
  if (isLocale(stored)) return stored
  for (const language of languages) {
    const code = String(language).split('-')[0].toLowerCase()
    if (isLocale(code)) return code
  }
  return defaultLocale
}

/** Remember the visitor's explicit choice. A no-op on the server or in private mode. */
export function rememberLocale(locale: Locale): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    /* storage can be blocked; the URL still shows the chosen language */
  }
}
