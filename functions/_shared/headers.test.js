import { describe, expect, it } from 'vitest'
import { withSecurityHeaders } from './headers.js'

describe('withSecurityHeaders', () => {
  it('adds the security headers to a Worker response', () => {
    const secured = withSecurityHeaders(new Response('ok'))
    expect(secured.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(secured.headers.get('X-Frame-Options')).toBe('DENY')
    expect(secured.headers.get('Strict-Transport-Security')).toContain('max-age=')
    expect(secured.headers.get('Content-Security-Policy')).toContain("default-src 'none'")
  })

  it('keeps a header the handler already set', () => {
    const original = new Response('ok', { headers: { 'X-Frame-Options': 'SAMEORIGIN' } })
    expect(withSecurityHeaders(original).headers.get('X-Frame-Options')).toBe('SAMEORIGIN')
  })
})
