import { describe, expect, it } from 'vitest'
import { decide } from './rate-limit.js'

const NOW = 1_700_000_000_000
const WINDOW = 60_000

describe('rate limit decide', () => {
  it('starts a new window', () => {
    expect(decide(undefined, NOW, 2, WINDOW)).toMatchObject({ allowed: true, count: 1, reset: NOW + WINDOW })
  })

  it('allows requests up to the limit', () => {
    const bucket = { count: 1, reset: NOW + WINDOW }
    expect(decide(bucket, NOW, 2, WINDOW)).toMatchObject({ allowed: true, count: 2 })
  })

  it('blocks requests over the limit', () => {
    const bucket = { count: 2, reset: NOW + WINDOW }
    const next = decide(bucket, NOW, 2, WINDOW)
    expect(next.allowed).toBe(false)
    expect(next.retryAfter).toBe(60)
  })

  it('resets once the window has passed', () => {
    const bucket = { count: 2, reset: NOW - 1 }
    expect(decide(bucket, NOW, 2, WINDOW)).toMatchObject({ allowed: true, count: 1, reset: NOW + WINDOW })
  })
})
