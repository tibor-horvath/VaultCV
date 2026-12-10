import { describe, expect, it, vi } from 'vitest'
import { fetchRepoSnapshot, isValidGithubLogin, isValidRepoName, listPublicRepos, summarizeLanguages } from './githubRepos'

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

function fakeFetch(routes: Record<string, Response | (() => Response)>) {
  return vi.fn(async (url: string) => {
    const path = url.replace('https://api.github.com', '')
    const hit = routes[path]
    if (!hit) return jsonResponse(404, { message: 'Not Found' })
    return typeof hit === 'function' ? hit() : hit.clone()
  })
}

const rawRepo = {
  name: 'RapidRepo',
  owner: { login: 'tibor-horvath' },
  html_url: 'https://github.com/tibor-horvath/RapidRepo',
  description: 'Unit of Work for .NET.',
  topics: ['csharp', 'dotnet'],
  license: { spdx_id: 'MIT' },
  created_at: '2024-10-16T16:04:31Z',
  private: false,
  stargazers_count: 99,
}

describe('validation', () => {
  it('accepts GitHub logins and rejects path tricks', () => {
    expect(isValidGithubLogin('tibor-horvath')).toBe(true)
    expect(isValidGithubLogin('a--b')).toBe(false)
    expect(isValidGithubLogin('../x')).toBe(false)
    expect(isValidRepoName('ci-toolkit')).toBe(true)
    expect(isValidRepoName('..')).toBe(false)
    expect(isValidRepoName('a/b')).toBe(false)
  })
})

describe('summarizeLanguages', () => {
  it('keeps the top three by name and sums the rest into Other', () => {
    expect(summarizeLanguages({ TypeScript: 1081281, JavaScript: 10488, CSS: 6327, Bicep: 4648, HTML: 857 })).toEqual([
      { name: 'TypeScript', percent: 98 },
      { name: 'JavaScript', percent: 1 },
      { name: 'CSS', percent: 0.6 },
      { name: 'Other', percent: 0.5 },
    ])
  })

  it('returns nothing for a repo without language data', () => {
    expect(summarizeLanguages({})).toEqual([])
  })
})

describe('fetchRepoSnapshot', () => {
  it('maps only the slow-changing fields', async () => {
    const fetchImpl = fakeFetch({
      '/repos/tibor-horvath/RapidRepo': jsonResponse(200, rawRepo),
      '/repos/tibor-horvath/RapidRepo/languages': jsonResponse(200, { 'C#': 1870336 }),
    })
    const snapshot = await fetchRepoSnapshot('tibor-horvath', 'RapidRepo', fetchImpl)
    expect(snapshot).toEqual({
      owner: 'tibor-horvath',
      name: 'RapidRepo',
      url: 'https://github.com/tibor-horvath/RapidRepo',
      description: 'Unit of Work for .NET.',
      topics: ['csharp', 'dotnet'],
      languages: [{ name: 'C#', percent: 100 }],
      license: 'MIT',
      createdAt: '2024-10-16T16:04:31Z',
    })
    expect(snapshot).not.toHaveProperty('stargazers_count')
  })

  it('returns null for a missing repo', async () => {
    expect(await fetchRepoSnapshot('tibor-horvath', 'gone', fakeFetch({}))).toBeNull()
  })

  it('returns null for a private repo even when a token can read it', async () => {
    const fetchImpl = fakeFetch({ '/repos/tibor-horvath/secret': jsonResponse(200, { ...rawRepo, name: 'secret', private: true }) })
    expect(await fetchRepoSnapshot('tibor-horvath', 'secret', fetchImpl)).toBeNull()
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('drops an unidentified license', async () => {
    const fetchImpl = fakeFetch({
      '/repos/o/r': jsonResponse(200, { ...rawRepo, name: 'r', license: { spdx_id: 'NOASSERTION' } }),
      '/repos/o/r/languages': jsonResponse(200, {}),
    })
    expect((await fetchRepoSnapshot('o', 'r', fetchImpl))?.license).toBeUndefined()
  })

  it('throws on server errors so the cache can serve the last good copy', async () => {
    const fetchImpl = fakeFetch({ '/repos/o/r': jsonResponse(503, {}) })
    await expect(fetchRepoSnapshot('o', 'r', fetchImpl)).rejects.toMatchObject({ status: 503 })
  })
})

describe('listPublicRepos', () => {
  it('lists public repos that are neither forks nor archived', async () => {
    const fetchImpl = fakeFetch({
      '/users/o/repos?type=owner&sort=updated&per_page=100': jsonResponse(200, [
        { name: 'keep', description: 'Kept', private: false, fork: false, archived: false },
        { name: 'fork', private: false, fork: true, archived: false },
        { name: 'old', private: false, fork: false, archived: true },
        { name: 'hidden', private: true, fork: false, archived: false },
      ]),
    })
    expect(await listPublicRepos('o', fetchImpl)).toEqual([{ name: 'keep', description: 'Kept' }])
  })
})
