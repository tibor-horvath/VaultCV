import { describe, expect, it } from 'vitest'
import type { CvOpenSourceRepo } from '../types/cv'
import {
  formatRepoSince,
  normalizeRepoUrl,
  repoFacts,
  repoMetaLine,
  safeRepoHref,
  visibleOpenSourceRepos,
  withoutRepoDuplicates,
} from './openSource'

const repo: CvOpenSourceRepo = {
  owner: 'o',
  name: 'RapidRepo',
  url: 'https://github.com/o/RapidRepo',
  topics: [],
  languages: [
    { name: 'C#', percent: 100 },
  ],
  license: 'MIT',
  createdAt: '2024-10-16T16:04:31Z',
}

describe('safeRepoHref', () => {
  it('allows only GitHub and NuGet package links for their kind', () => {
    expect(safeRepoHref('https://github.com/o/r', 'github')).toBe('https://github.com/o/r')
    expect(safeRepoHref('https://evil.example/o/r', 'github')).toBeUndefined()
    expect(safeRepoHref('javascript:alert(1)', 'github')).toBeUndefined()
    expect(safeRepoHref('https://www.nuget.org/packages/Pkg', 'nuget')).toBe('https://www.nuget.org/packages/Pkg')
    expect(safeRepoHref(undefined, 'nuget')).toBeUndefined()
  })

  it('drops repos without a usable GitHub link', () => {
    expect(visibleOpenSourceRepos([repo, { ...repo, name: 'x', url: 'https://example.com' }]).map((r) => r.name)).toEqual(['RapidRepo'])
  })
})

describe('withoutRepoDuplicates', () => {
  it('hides a hand-written project that links to a shown repo', () => {
    expect(normalizeRepoUrl('http://www.github.com/O/RapidRepo.git/')).toBe('https://github.com/o/rapidrepo')
    const projects = [
      { name: 'Dup', description: '', links: [{ label: 'github', url: 'https://github.com/O/rapidrepo/' }] },
      { name: 'Client app', description: '', links: [{ label: 'web', url: 'https://example.com' }] },
    ]
    expect(withoutRepoDuplicates(projects, [repo]).map((p) => p.name)).toEqual(['Client app'])
  })
})

describe('formatting', () => {
  it('formats the creation month in the CV language', () => {
    expect(formatRepoSince(repo.createdAt, 'en')).toBe('Oct 2024')
    expect(formatRepoSince('not a date', 'en')).toBe('')
  })

  it('builds the PDF meta line', () => {
    expect(repoMetaLine(repo, { locale: 'en', otherLabel: 'Other', sinceTemplate: 'Since {date}' })).toBe('C# 100% · MIT · Since Oct 2024')
    expect(repoMetaLine({ ...repo, languages: [], license: undefined }, { locale: 'en', otherLabel: 'Other', sinceTemplate: '{date} óta' })).toBe(
      'Oct 2024 óta',
    )
  })

  it('lists the ledger facts one per line, leaving out missing ones', () => {
    const opts = { locale: 'en', otherLabel: 'Egyéb', sinceTemplate: 'Since {date}' }
    expect(repoFacts(repo, opts)).toEqual(['C#', 'MIT', 'Since Oct 2024'])
    expect(repoFacts({ ...repo, languages: [{ name: 'Other', percent: 100 }], license: undefined, createdAt: undefined }, opts)).toEqual(['Egyéb'])
    expect(repoFacts({ ...repo, languages: [], license: undefined, createdAt: 'nope' }, opts)).toEqual([])
  })
})
