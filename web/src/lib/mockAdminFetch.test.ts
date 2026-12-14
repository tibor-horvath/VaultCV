import { beforeAll, describe, expect, it } from 'vitest'
import { installMockAdminFetch } from './mockAdminFetch'
import { DEMO_ACCESS_CODE, redeemMockLink } from './mockStore'
import { siteUrl } from './siteUrl'

type LinksBody = { links: { rowKey: string; revokedAtEpoch?: number; expiresAtEpoch: number }[] }

describe('mock admin share links', () => {
  beforeAll(() => installMockAdminFetch())

  it('lists the seeded active, revoked and expired links', async () => {
    const body = (await (await fetch('/api/manage/links')).json()) as LinksBody
    const now = Date.now() / 1000
    expect(body.links.some((l) => l.rowKey === DEMO_ACCESS_CODE && !l.revokedAtEpoch && l.expiresAtEpoch > now)).toBe(true)
    expect(body.links.some((l) => l.revokedAtEpoch)).toBe(true)
    expect(body.links.some((l) => !l.revokedAtEpoch && l.expiresAtEpoch <= now)).toBe(true)
  })

  it('creates a link that opens the CV until it is revoked', async () => {
    const created = await fetch('/api/manage/links', {
      method: 'POST',
      body: JSON.stringify({ notes: 'Fictional hiring manager', expiresInDays: 7 }),
    })
    const { id } = (await created.json()) as { id: string }
    expect(id).toMatch(/^[a-z0-9]+$/)
    expect(redeemMockLink(id)).toBe(true)

    const revoked = await fetch(`/api/manage/links/${encodeURIComponent(id)}/revoke`, { method: 'POST' })
    expect(revoked.status).toBe(200)
    expect(redeemMockLink(id)).toBe(false)
  })

  it('refuses unknown codes and revoking unknown links', async () => {
    expect(redeemMockLink('no-such-link')).toBe(false)
    expect((await fetch('/api/manage/links/no-such-link/revoke', { method: 'POST' })).status).toBe(404)
  })
})

describe('siteUrl', () => {
  it('builds an absolute URL under the site base', () => {
    expect(siteUrl('/')).toBe(`${window.location.origin}/`)
    expect(siteUrl('admin')).toBe(`${window.location.origin}/admin`)
  })
})
