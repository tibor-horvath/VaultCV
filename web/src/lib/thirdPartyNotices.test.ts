import { describe, expect, it } from 'vitest'
import {
  displayLicense,
  licenseFilters,
  matchesFilter,
  parseThirdPartyNotices,
  toSourceHref,
  type NoticeEntry,
} from './thirdPartyNotices'

const RULE = '-'.repeat(80)

function notices(...sections: string[]): string {
  const intro = 'THIRD-PARTY NOTICES\n\nThis copy includes the software below.'
  return [intro, ...sections].join(`\n\n${RULE}\n\n`) + '\n'
}

const SAMPLE = notices(
  'VaultCV\n\nMIT License\n\nCopyright (c) 2026 Example Author',
  'Sample font (web/src/assets/fonts)\n\nCopyright (c) 2020 Font Makers\n\nThis Font Software is licensed under the SIL Open Font License, Version 1.1.',
  '@scope/widget 1.2.3\nLicense: MIT\nSource: git+https://github.com/example/widget.git\n\nMIT License\n\nCopyright (c) 2021 Widget Folks',
  'tiny-lib 0.4.0\nLicense: ISC\n\nISC License\n\nCopyright (c) Tiny Lib Authors',
  'dual 3.0.0\nLicense: (MPL-2.0 OR Apache-2.0)\nSource: git://github.com/example/dual.git\n\nApache License\nVersion 2.0',
)

describe('parseThirdPartyNotices', () => {
  it('reads the project, assets and packages in file order', () => {
    const entries = parseThirdPartyNotices(SAMPLE)!
    expect(entries.map((e) => [e.kind, e.name, e.version, e.license])).toEqual([
      ['project', 'VaultCV', '', 'MIT'],
      ['asset', 'Sample font', '', 'OFL-1.1'],
      ['package', '@scope/widget', '1.2.3', 'MIT'],
      ['package', 'tiny-lib', '0.4.0', 'ISC'],
      ['package', 'dual', '3.0.0', '(MPL-2.0 OR Apache-2.0)'],
    ])
  })

  it('keeps the license text without the head lines', () => {
    const entries = parseThirdPartyNotices(SAMPLE)!
    expect(entries[2].text).toBe('MIT License\n\nCopyright (c) 2021 Widget Folks')
    expect(entries[3].text).toBe('ISC License\n\nCopyright (c) Tiny Lib Authors')
    expect(entries[0].text).toBe('MIT License\n\nCopyright (c) 2026 Example Author')
  })

  it('turns git sources into https links and leaves out a missing one', () => {
    const entries = parseThirdPartyNotices(SAMPLE)!
    expect(entries[2].sourceUrl).toBe('https://github.com/example/widget')
    expect(entries[3].sourceUrl).toBeUndefined()
    expect(entries[4].sourceUrl).toBe('https://github.com/example/dual')
  })

  it('reads Windows line endings', () => {
    expect(parseThirdPartyNotices(SAMPLE.replace(/\n/g, '\r\n'))).toEqual(parseThirdPartyNotices(SAMPLE))
  })

  it('returns null for anything that is not a notices file, like the app shell', () => {
    expect(parseThirdPartyNotices('<!doctype html><html></html>')).toBeNull()
    expect(parseThirdPartyNotices('')).toBeNull()
  })
})

describe('toSourceHref', () => {
  it('only links http(s) addresses', () => {
    expect(toSourceHref('https://example.dev/')).toBe('https://example.dev/')
    expect(toSourceHref('git+ssh://git@github.com/example/x.git')).toBeUndefined()
    expect(toSourceHref('javascript:alert(1)')).toBeUndefined()
    expect(toSourceHref(undefined)).toBeUndefined()
  })
})

describe('displayLicense', () => {
  it('drops the brackets of an expression and lowers its operators', () => {
    expect(displayLicense('(MPL-2.0 OR Apache-2.0)')).toBe('MPL-2.0 or Apache-2.0')
    expect(displayLicense('MIT')).toBe('MIT')
  })
})

describe('licenseFilters', () => {
  const pkg = (name: string, license: string): NoticeEntry => ({ kind: 'package', name, version: '1.0.0', license, text: '' })
  const packages = [pkg('a', 'MIT'), pkg('b', 'MIT'), pkg('c', 'MIT'), pkg('d', 'ISC'), pkg('e', 'ISC'), pkg('f', '0BSD'), pkg('g', 'CC0-1.0')]

  it('gives shared licenses their own filter, most common first, and groups the rest under Other', () => {
    expect(licenseFilters(packages)).toEqual([
      { id: 'MIT', count: 3 },
      { id: 'ISC', count: 2 },
      { id: 'other', count: 2 },
    ])
  })

  it('leaves Other out when every license has its own filter', () => {
    expect(licenseFilters(packages.slice(0, 5)).map((f) => f.id)).toEqual(['MIT', 'ISC'])
  })

  it('matches packages to a filter', () => {
    const filters = licenseFilters(packages)
    const names = (filter: string | null) => packages.filter((p) => matchesFilter(p, filter, filters)).map((p) => p.name)
    expect(names(null)).toHaveLength(7)
    expect(names('ISC')).toEqual(['d', 'e'])
    expect(names('other')).toEqual(['f', 'g'])
  })
})
