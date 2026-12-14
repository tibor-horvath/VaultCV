import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/profileBlobStore', () => ({
  readProfileJsonV2: vi.fn(async () => ''),
}))

vi.mock('../lib/localeRegistry', () => ({
  normalizeLocale: (value: string | undefined) => (value ?? 'en').trim().toLowerCase() || 'en',
  readSupportedLocalesCached: vi.fn(async () => ['en', 'hu']),
}))

vi.mock('../lib/openSource', () => ({
  resolveOpenSource: vi.fn(async (data: Record<string, unknown>) => {
    delete data.openSource
    data.openSourceRepos = [{ owner: 'me', name: 'repo' }]
  }),
}))

vi.mock('../lib/swaAuth', () => ({
  requireAdmin: vi.fn(() => ({ ok: true, principal: { userId: 'admin-user', userRoles: ['admin'] } })),
}))

import { readProfileJsonV2 } from '../lib/profileBlobStore'
import { requireAdmin } from '../lib/swaAuth'
import handler from './index'

async function run(req: { method?: string; query?: Record<string, string> }) {
  const context: { res?: { status: number; body?: unknown } } = {}
  await handler(context, { method: 'GET', headers: {}, ...req })
  return context.res!
}

beforeEach(() => {
  process.env.CV_PROFILE_SLUG = 'me'
})

afterEach(() => {
  vi.clearAllMocks()
  delete process.env.CV_PROFILE_SLUG
})

describe('GET /api/manage/cv', () => {
  it('serves the private CV as visitors get it, with the admin photo endpoint', async () => {
    vi.mocked(readProfileJsonV2).mockResolvedValueOnce(
      JSON.stringify({ basics: { name: 'Me', photoUrl: '/api/private-profile/image' }, openSource: { githubUser: 'me', repos: [] } }),
    )
    const res = await run({ query: { locale: 'hu' } })

    expect(res.status).toBe(200)
    expect(readProfileJsonV2).toHaveBeenCalledWith(expect.objectContaining({ kind: 'private', locale: 'hu', slugFromName: 'me' }))
    expect(res.body).toEqual({
      locale: 'hu',
      basics: { name: 'Me', photoUrl: '/api/manage/profile/image' },
      openSourceRepos: [{ owner: 'me', name: 'repo' }],
    })
  })

  it('answers 404 when the locale has no CV yet', async () => {
    expect((await run({ query: { locale: 'en' } })).status).toBe(404)
  })

  it('rejects unsupported locales', async () => {
    expect((await run({ query: { locale: 'xx' } })).status).toBe(400)
  })

  it('requires an admin', async () => {
    vi.mocked(requireAdmin).mockReturnValueOnce({ ok: false, status: 401 } as never)
    expect((await run({})).status).toBe(401)
    expect(readProfileJsonV2).not.toHaveBeenCalled()
  })

  it('only answers GET', async () => {
    expect((await run({ method: 'PUT' })).status).toBe(405)
  })
})
