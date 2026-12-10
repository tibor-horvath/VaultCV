import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./profileBlobStore', () => ({
  readGithubCacheJson: vi.fn(async () => ''),
  writeGithubCacheJson: vi.fn(async () => undefined),
}))

import { CACHE_SCHEMA_VERSION, clearGithubMemoryCache, getRepoSnapshots } from './githubCache'
import type { RepoSnapshot } from './githubRepos'

const snapshot = (name: string, description = 'd'): RepoSnapshot => ({
  owner: 'o',
  name,
  url: `https://github.com/o/${name}`,
  description,
  topics: [],
  languages: [],
})

const HOUR = 60 * 60 * 1000

function deps(overrides: Partial<Parameters<typeof getRepoSnapshots>[2]> = {}) {
  let clock = 1_000_000
  const store = { text: '' }
  return {
    advance: (ms: number) => (clock += ms),
    store,
    deps: {
      slugFromName: 'john-doe',
      now: () => clock,
      readCache: vi.fn(async () => store.text),
      writeCache: vi.fn(async (_slug: string, text: string) => void (store.text = text)),
      fetchSnapshot: vi.fn(async (_o: string, n: string) => snapshot(n)),
      ...overrides,
    },
  }
}

beforeEach(() => clearGithubMemoryCache())
afterEach(() => delete process.env.GITHUB_CACHE_TTL_MINUTES)

describe('getRepoSnapshots', () => {
  it('fetches once and serves later calls from the cache within the TTL', async () => {
    const t = deps()
    await getRepoSnapshots('o', ['a', 'b'], t.deps)
    t.advance(30 * 60 * 1000)
    const second = await getRepoSnapshots('o', ['a', 'b'], t.deps)
    expect(t.deps.fetchSnapshot).toHaveBeenCalledTimes(2)
    expect(second.get('o/a')?.name).toBe('a')
    expect(JSON.parse(t.store.text).schemaVersion).toBe(CACHE_SCHEMA_VERSION)
  })

  it('refreshes after the TTL', async () => {
    const t = deps()
    await getRepoSnapshots('o', ['a'], t.deps)
    t.advance(HOUR + 1)
    t.deps.fetchSnapshot.mockResolvedValueOnce(snapshot('a', 'new'))
    const result = await getRepoSnapshots('o', ['a'], t.deps)
    expect(result.get('o/a')?.description).toBe('new')
  })

  it('serves the stale copy when GitHub fails', async () => {
    const t = deps()
    await getRepoSnapshots('o', ['a'], t.deps)
    t.advance(HOUR + 1)
    t.deps.fetchSnapshot.mockRejectedValueOnce(new Error('down'))
    const result = await getRepoSnapshots('o', ['a'], t.deps)
    expect(result.get('o/a')?.description).toBe('d')
  })

  it('leaves a never-fetched repo out when GitHub fails', async () => {
    const t = deps()
    t.deps.fetchSnapshot.mockRejectedValueOnce(new Error('down'))
    const result = await getRepoSnapshots('o', ['a'], t.deps)
    expect(result.has('o/a')).toBe(false)
  })

  it('reads the shared blob on a cold instance', async () => {
    const t = deps()
    t.store.text = JSON.stringify({ schemaVersion: CACHE_SCHEMA_VERSION, entries: { 'o/a': { cachedAt: 1_000_000, snapshot: snapshot('a', 'blob') } } })
    const result = await getRepoSnapshots('o', ['a'], t.deps)
    expect(result.get('o/a')?.description).toBe('blob')
    expect(t.deps.fetchSnapshot).not.toHaveBeenCalled()
  })

  it('ignores a blob written by another schema version', async () => {
    const t = deps()
    t.store.text = JSON.stringify({ schemaVersion: 0, entries: { 'o/a': { cachedAt: 1_000_000, snapshot: snapshot('a', 'old') } } })
    const result = await getRepoSnapshots('o', ['a'], t.deps)
    expect(result.get('o/a')?.description).toBe('d')
  })

  it('honours GITHUB_CACHE_TTL_MINUTES', async () => {
    process.env.GITHUB_CACHE_TTL_MINUTES = '5'
    const t = deps()
    await getRepoSnapshots('o', ['a'], t.deps)
    t.advance(6 * 60 * 1000)
    await getRepoSnapshots('o', ['a'], t.deps)
    expect(t.deps.fetchSnapshot).toHaveBeenCalledTimes(2)
  })
})
