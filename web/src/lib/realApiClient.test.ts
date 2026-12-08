import { afterEach, describe, expect, it, vi } from 'vitest'
import { RealApiClient } from './realApiClient'

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('RealApiClient.exchangeAccessCode', () => {
  it('returns the session expiry from a cookie-only response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: true, expiresAtEpoch: 1_800_000_000 })))
    const res = await new RealApiClient().exchangeAccessCode(' share-id ')
    expect(res).toEqual({ ok: true, data: { expiresAt: new Date(1_800_000_000 * 1000).toISOString() } })
    const init = vi.mocked(fetch).mock.calls[0][1] as RequestInit
    expect(init.body).toBe(JSON.stringify({ shareId: 'share-id' }))
    expect(init.credentials).toBe('same-origin')
  })

  it('succeeds without an expiry when the server omits it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: true })))
    const res = await new RealApiClient().exchangeAccessCode('share-id')
    expect(res).toEqual({ ok: true, data: { expiresAt: undefined } })
  })

  it('maps 429 to rate_limited', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(429, { error: 'Too many attempts.' })))
    const res = await new RealApiClient().exchangeAccessCode('share-id')
    expect(res).toEqual({ ok: false, status: 429, code: 'rate_limited', details: undefined })
  })
})

describe('RealApiClient.fetchCv', () => {
  it('sends no session token header and relies on the cookie', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(401, { error: 'Unauthorized' })))
    await new RealApiClient().fetchCv('en')
    const init = vi.mocked(fetch).mock.calls[0][1] as RequestInit
    const headers = init.headers as Record<string, string>
    expect(Object.keys(headers).map((k) => k.toLowerCase())).not.toContain('authorization')
    expect(Object.keys(headers).map((k) => k.toLowerCase())).not.toContain('x-cv-session-token')
    expect(init.credentials).toBe('same-origin')
  })
})
