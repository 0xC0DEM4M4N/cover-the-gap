import { describe, expect, it } from 'vitest'
import { defaultLocale, isLocale, pickLocale } from './i18n'

describe('isLocale', () => {
  it('accepts a supported language and rejects anything else', () => {
    expect(isLocale('en')).toBe(true)
    expect(isLocale('fr')).toBe(true)
    expect(isLocale('de')).toBe(false)
    expect(isLocale(null)).toBe(false)
    expect(isLocale('')).toBe(false)
  })
})

describe('pickLocale', () => {
  it('prefers an explicit choice over the browser languages', () => {
    expect(pickLocale('fr', ['en-GB'])).toBe('fr')
  })

  it('uses the first supported browser language', () => {
    expect(pickLocale(null, ['de-DE', 'fr-CA', 'en-GB'])).toBe('fr')
  })

  it('matches on the language part of a regional tag', () => {
    expect(pickLocale(null, ['en-GB'])).toBe('en')
    expect(pickLocale(null, ['fr'])).toBe('fr')
  })

  it('falls back to the default when nothing matches', () => {
    expect(pickLocale(null, ['de-DE', 'es-ES'])).toBe(defaultLocale)
    expect(pickLocale('de', [])).toBe(defaultLocale)
  })
})
