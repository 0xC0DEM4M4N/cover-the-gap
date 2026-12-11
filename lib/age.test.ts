import { describe, expect, it } from 'vitest'
import { checkBirthYear, MIN_AGE } from './age'

describe('age check', () => {
  const now = new Date(2026, 11, 11)
  it('passes anyone who turns the minimum age this year or is older', () => {
    expect(checkBirthYear(2026 - MIN_AGE, now)).toBe('ok')
    expect(checkBirthYear(1985, now)).toBe('ok')
  })
  it('blocks younger people', () => expect(checkBirthYear(2026 - MIN_AGE + 1, now)).toBe('under'))
  it('rejects years that cannot be a birth year', () => {
    expect(checkBirthYear(NaN, now)).toBe('invalid')
    expect(checkBirthYear(2027, now)).toBe('invalid')
    expect(checkBirthYear(1890, now)).toBe('invalid')
  })
})
