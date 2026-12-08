import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/shareLinksTable', () => ({
  validateShareLink: vi.fn(async () => ({ ok: true, entity: {} })),
  markShareLinkViewed: vi.fn(async () => undefined),
}))

import { resetAuthRateLimit } from '../lib/authRateLimit'
import { markShareLinkViewed, validateShareLink } from '../lib/shareLinksTable'
import handler from './index'

const originalEnv = { ...process.env }

function resetEnv() {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key]
  }
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key]
    else process.env[key] = value
  }
}

// A valid-format share id (base64url, 16–64 chars)
const VALID_SHARE_ID = 'aaaaaaaaaaaaaaaaaaaaaa'

afterEach(() => {
  vi.restoreAllMocks()
  resetEnv()
  resetAuthRateLimit()
})

describe('/api/auth', () => {
  it('returns 500 when signing secret is not configured', async () => {
    delete process.env.CV_SESSION_SIGNING_KEY
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    expect(context.res).toMatchObject({ status: 500, body: { error: 'Server is not configured.' } })
  })

  it('returns 400 when shareId is missing from body', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const context: { res?: unknown } = {}
    await handler(context, { body: {} })
    expect(context.res).toMatchObject({ status: 400, body: { error: 'Missing share id.' } })
  })

  it('returns 400 when body is null', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const context: { res?: unknown } = {}
    await handler(context, { body: null })
    expect(context.res).toMatchObject({ status: 400, body: { error: 'Missing share id.' } })
  })

  it('returns 400 for invalid shareId format (contains spaces)', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: 'bad id with spaces!' } })
    expect(context.res).toMatchObject({ status: 400, body: { error: 'Invalid share id format.' } })
  })

  it('returns 400 for too-short shareId', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: 'abc' } })
    expect(context.res).toMatchObject({ status: 400 })
  })

  it('returns 401 when share link validation returns not_found', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    ;(validateShareLink as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: false, reason: 'not_found' })
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    expect(context.res).toMatchObject({ status: 401, body: { error: 'Unauthorized' } })
  })

  it('returns 401 when share link is revoked', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    ;(validateShareLink as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: false, reason: 'revoked' })
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    expect(context.res).toMatchObject({ status: 401 })
  })

  it('returns 401 when share link is expired', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    ;(validateShareLink as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: false, reason: 'expired' })
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    expect(context.res).toMatchObject({ status: 401 })
  })

  it('returns 200 with the session expiry but no token in the body', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const before = Math.floor(Date.now() / 1000)
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    expect(context.res).toMatchObject({ status: 200 })
    const body = (context.res as { body: Record<string, unknown> }).body
    expect(body).not.toHaveProperty('accessToken')
    expect(body.ok).toBe(true)
    expect(body.expiresAtEpoch).toBeGreaterThanOrEqual(before + 3600)
  })

  it('still unlocks when recording the view fails', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    ;(markShareLinkViewed as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('table down'))
    const warn = vi.fn()
    const context: { res?: unknown; log: { warn: typeof warn } } = { log: { warn } }
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    expect(context.res).toMatchObject({ status: 200 })
    expect(warn).toHaveBeenCalled()
  })

  it('calls markShareLinkViewed on success', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    expect(markShareLinkViewed).toHaveBeenCalledWith(VALID_SHARE_ID)
  })

  it('sets set-cookie header on success', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    const res = context.res as { headers: Record<string, string> }
    expect(res.headers['set-cookie']).toContain('cv_session=')
    expect(res.headers['set-cookie']).toContain('HttpOnly')
    expect(res.headers['set-cookie']).toContain('Secure')
  })

  it('accepts shareId via legacy "share" field', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const context: { res?: unknown } = {}
    await handler(context, { body: { share: VALID_SHARE_ID } })
    expect(context.res).toMatchObject({ status: 200 })
  })

  it('includes cache-control: no-store header', async () => {
    process.env.CV_SESSION_SIGNING_KEY = 'secret'
    const context: { res?: unknown } = {}
    await handler(context, { body: { shareId: VALID_SHARE_ID } })
    const res = context.res as { headers: Record<string, string> }
    expect(res.headers['cache-control']).toBe('no-store')
  })

  describe('rate limiting', () => {
    const fromIp = (ip: string) => ({ 'x-forwarded-for': `${ip}:51234` })

    it('returns 429 with retry-after after too many failed attempts from one client', async () => {
      process.env.CV_SESSION_SIGNING_KEY = 'secret'
      process.env.CV_AUTH_MAX_FAILURES = '3'
      ;(validateShareLink as ReturnType<typeof vi.fn>).mockClear()
      for (let i = 0; i < 3; i++) {
        const context: { res?: unknown } = {}
        await handler(context, { body: { shareId: 'bad' }, headers: fromIp('203.0.113.7') })
        expect(context.res).toMatchObject({ status: 400 })
      }
      const context: { res?: unknown } = {}
      await handler(context, { body: { shareId: VALID_SHARE_ID }, headers: fromIp('203.0.113.7') })
      expect(context.res).toMatchObject({ status: 429, body: { error: 'Too many attempts.' } })
      const res = context.res as { headers: Record<string, string> }
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0)
      expect(validateShareLink).not.toHaveBeenCalled()
    })

    it('counts rejected share links as failures', async () => {
      process.env.CV_SESSION_SIGNING_KEY = 'secret'
      process.env.CV_AUTH_MAX_FAILURES = '1'
      ;(validateShareLink as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: false, reason: 'not_found' })
      await handler({}, { body: { shareId: VALID_SHARE_ID }, headers: fromIp('203.0.113.8') })
      const context: { res?: unknown } = {}
      await handler(context, { body: { shareId: VALID_SHARE_ID }, headers: fromIp('203.0.113.8') })
      expect(context.res).toMatchObject({ status: 429 })
    })

    it('does not count successful unlocks and keeps clients apart', async () => {
      process.env.CV_SESSION_SIGNING_KEY = 'secret'
      process.env.CV_AUTH_MAX_FAILURES = '1'
      for (let i = 0; i < 3; i++) {
        const context: { res?: unknown } = {}
        await handler(context, { body: { shareId: VALID_SHARE_ID }, headers: fromIp('203.0.113.9') })
        expect(context.res).toMatchObject({ status: 200 })
      }
      await handler({}, { body: { shareId: 'bad' }, headers: fromIp('203.0.113.10') })
      const other: { res?: unknown } = {}
      await handler(other, { body: { shareId: VALID_SHARE_ID }, headers: fromIp('203.0.113.11') })
      expect(other.res).toMatchObject({ status: 200 })
    })
  })
})
