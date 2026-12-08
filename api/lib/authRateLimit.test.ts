import { afterEach, describe, expect, it } from 'vitest'
import { checkAuthRateLimit, getClientKey, recordAuthFailure, resetAuthRateLimit } from './authRateLimit'

const originalMax = process.env.CV_AUTH_MAX_FAILURES
const originalWindow = process.env.CV_AUTH_FAILURE_WINDOW_SECONDS

afterEach(() => {
  resetAuthRateLimit()
  if (originalMax === undefined) delete process.env.CV_AUTH_MAX_FAILURES
  else process.env.CV_AUTH_MAX_FAILURES = originalMax
  if (originalWindow === undefined) delete process.env.CV_AUTH_FAILURE_WINDOW_SECONDS
  else process.env.CV_AUTH_FAILURE_WINDOW_SECONDS = originalWindow
})

describe('getClientKey', () => {
  it('prefers x-azure-clientip', () => {
    expect(getClientKey({ 'X-Azure-ClientIP': '198.51.100.1', 'x-forwarded-for': '203.0.113.1' })).toBe('198.51.100.1')
  })

  it('takes the first x-forwarded-for entry and strips the port', () => {
    expect(getClientKey({ 'x-forwarded-for': '203.0.113.1:6123, 10.0.0.1' })).toBe('203.0.113.1')
  })

  it('handles bracketed and bare IPv6 addresses', () => {
    expect(getClientKey({ 'x-forwarded-for': '[2001:db8::1]:443' })).toBe('2001:db8::1')
    expect(getClientKey({ 'x-forwarded-for': '2001:DB8::1' })).toBe('2001:db8::1')
  })

  it('falls back to a shared key when no header is present', () => {
    expect(getClientKey(undefined)).toBe('unknown')
    expect(getClientKey({})).toBe('unknown')
  })
})

describe('auth rate limit', () => {
  it('limits a client after the configured number of failures', () => {
    process.env.CV_AUTH_MAX_FAILURES = '2'
    const now = 1_000_000
    expect(checkAuthRateLimit('a', now)).toEqual({ limited: false })
    recordAuthFailure('a', now)
    expect(checkAuthRateLimit('a', now)).toEqual({ limited: false })
    recordAuthFailure('a', now)
    expect(checkAuthRateLimit('a', now)).toEqual({ limited: true, retryAfterSeconds: 15 * 60 })
    expect(checkAuthRateLimit('b', now)).toEqual({ limited: false })
  })

  it('reports the time left in the window and resets after it', () => {
    process.env.CV_AUTH_MAX_FAILURES = '1'
    process.env.CV_AUTH_FAILURE_WINDOW_SECONDS = '60'
    const start = 5_000_000
    recordAuthFailure('a', start)
    expect(checkAuthRateLimit('a', start + 20_000)).toEqual({ limited: true, retryAfterSeconds: 40 })
    expect(checkAuthRateLimit('a', start + 60_000)).toEqual({ limited: false })
    recordAuthFailure('a', start + 60_000)
    expect(checkAuthRateLimit('a', start + 60_001)).toEqual({ limited: true, retryAfterSeconds: 60 })
  })

  it('ignores out-of-range configuration', () => {
    process.env.CV_AUTH_MAX_FAILURES = '0'
    const now = 1_000
    for (let i = 0; i < 9; i++) recordAuthFailure('a', now)
    expect(checkAuthRateLimit('a', now)).toEqual({ limited: false })
    recordAuthFailure('a', now)
    expect(checkAuthRateLimit('a', now).limited).toBe(true)
  })
})
