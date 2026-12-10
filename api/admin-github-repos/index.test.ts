import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/swaAuth', () => ({
  requireAdmin: vi.fn(() => ({ ok: true, principal: { userId: 'admin-user', userRoles: ['admin'] } })),
}))

vi.mock('../lib/githubRepos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/githubRepos')>()
  return { ...actual, listPublicRepos: vi.fn() }
})

import { GitHubError, listPublicRepos } from '../lib/githubRepos'
import { requireAdmin } from '../lib/swaAuth'
import handler from './index'

const list = listPublicRepos as unknown as ReturnType<typeof vi.fn>

async function run(req: { method?: string; query?: Record<string, string> }) {
  const context: { res?: { status: number; body?: unknown } } = {}
  await handler(context, { method: 'GET', ...req })
  return context.res!
}

afterEach(() => vi.clearAllMocks())

describe('/api/manage/github-repos', () => {
  it('requires an admin', async () => {
    ;(requireAdmin as ReturnType<typeof vi.fn>).mockReturnValueOnce({ ok: false, status: 401, error: 'Unauthorized' })
    expect(await run({ query: { user: 'o' } })).toMatchObject({ status: 401 })
    expect(list).not.toHaveBeenCalled()
  })

  it('rejects an invalid username before calling GitHub', async () => {
    expect(await run({ query: { user: '../etc' } })).toMatchObject({ status: 400 })
    expect(list).not.toHaveBeenCalled()
  })

  it('lists the repositories', async () => {
    list.mockResolvedValueOnce([{ name: 'a', description: 'A' }])
    expect(await run({ query: { user: 'o' } })).toMatchObject({ status: 200, body: { repos: [{ name: 'a', description: 'A' }] } })
  })

  it('maps an unknown user to 404 and other GitHub failures to 502', async () => {
    list.mockRejectedValueOnce(new GitHubError('nope', 404))
    expect(await run({ query: { user: 'o' } })).toMatchObject({ status: 404 })
    list.mockRejectedValueOnce(new GitHubError('down', 503))
    expect(await run({ query: { user: 'o' } })).toMatchObject({ status: 502 })
  })

  it('allows only GET', async () => {
    expect(await run({ method: 'POST', query: { user: 'o' } })).toMatchObject({ status: 405 })
  })
})
