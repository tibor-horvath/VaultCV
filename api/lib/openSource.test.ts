import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('./githubCache', () => ({
  repoCacheKey: (owner: string, name: string) => `${owner}/${name}`.toLowerCase(),
  getRepoSnapshots: vi.fn(),
}))

import { getRepoSnapshots } from './githubCache'
import { parseOpenSourceConfig, resolveOpenSource } from './openSource'

const getSnapshots = getRepoSnapshots as unknown as ReturnType<typeof vi.fn>

afterEach(() => vi.clearAllMocks())

const snap = (name: string) => ({
  owner: 'o',
  name,
  url: `https://github.com/o/${name}`,
  description: `${name} from GitHub`,
  topics: ['t'],
  languages: [{ name: 'C#', percent: 100 }],
  license: 'MIT',
  createdAt: '2024-10-16T16:04:31Z',
})

describe('parseOpenSourceConfig', () => {
  it('keeps valid choices and drops malformed ones', () => {
    expect(
      parseOpenSourceConfig({
        githubUser: ' o ',
        repos: [{ name: 'a', nugetPackageId: 'Pkg.A', description: ' Leírás ' }, { name: '../x' }, { name: 'A' }, { name: 'b', nugetPackageId: 'bad id' }],
      }),
    ).toEqual({
      githubUser: 'o',
      hidden: false,
      repos: [{ name: 'a', nugetPackageId: 'Pkg.A', description: 'Leírás' }, { name: 'b' }],
    })
  })

  it('rejects an invalid username', () => {
    expect(parseOpenSourceConfig({ githubUser: 'bad/user', repos: [{ name: 'a' }] })).toBeNull()
  })
})

describe('resolveOpenSource', () => {
  it('replaces the choices with current GitHub data, in the chosen order', async () => {
    getSnapshots.mockResolvedValueOnce(
      new Map([
        ['o/b', snap('b')],
        ['o/a', snap('a')],
        ['o/gone', null],
      ]),
    )
    const data: Record<string, unknown> = {
      openSource: { githubUser: 'o', repos: [{ name: 'b' }, { name: 'gone' }, { name: 'a', nugetPackageId: 'Pkg.A', description: 'Saját leírás' }] },
    }
    await resolveOpenSource(data, { slugFromName: 'john-doe' })
    expect(data.openSource).toBeUndefined()
    expect(data.openSourceRepos).toEqual([
      snap('b'),
      { ...snap('a'), description: 'Saját leírás', nugetUrl: 'https://www.nuget.org/packages/Pkg.A' },
    ])
  })

  it('serves nothing when the group is hidden, and never trusts a stored openSourceRepos', async () => {
    const data: Record<string, unknown> = {
      openSource: { githubUser: 'o', hidden: true, repos: [{ name: 'a' }] },
      openSourceRepos: [{ name: 'injected' }],
    }
    await resolveOpenSource(data, { slugFromName: 'john-doe' })
    expect(data).toEqual({})
    expect(getSnapshots).not.toHaveBeenCalled()
  })

  it('never fails the CV when GitHub lookups throw', async () => {
    getSnapshots.mockRejectedValueOnce(new Error('boom'))
    const data: Record<string, unknown> = { openSource: { githubUser: 'o', repos: [{ name: 'a' }] } }
    await expect(resolveOpenSource(data, { slugFromName: 'john-doe' })).resolves.toBeUndefined()
    expect(data.openSourceRepos).toBeUndefined()
  })
})
