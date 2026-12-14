import { describe, expect, it } from 'vitest'
import { companyKey, companySpan, isSameCompany, normalizeExperience, parseCvDate } from './experience'

type Legacy = { id?: string; company?: string; role?: string; start?: string; end?: string; location?: string; links?: unknown }

function legacy(over: Legacy) {
  return { company: 'Acme', role: 'Dev', start: '2020', highlights: [], ...over }
}

function roleIds(input: unknown[]) {
  return normalizeExperience(input).map((c) => c.roles.map((r) => r.id))
}

describe('companyKey / isSameCompany', () => {
  it('ignores case and stray spaces', () => {
    expect(companyKey('  Példa-Szoftver   Kft. ')).toBe('példa-szoftver kft.')
    expect(isSameCompany('Acme Ltd', 'acme  ltd ')).toBe(true)
  })

  it('never matches empty names', () => {
    expect(isSameCompany('', '')).toBe(false)
  })
})

describe('parseCvDate', () => {
  it('reads year and month in the CV languages and numeric forms', () => {
    expect(parseCvDate('2021 October')).toEqual({ year: 2021, month: 10 })
    expect(parseCvDate('März 2020')).toEqual({ year: 2020, month: 3 })
    expect(parseCvDate('2018. március')).toEqual({ year: 2018, month: 3 })
    expect(parseCvDate('2021-09')).toEqual({ year: 2021, month: 9 })
    expect(parseCvDate('11/2022')).toEqual({ year: 2022, month: 11 })
    expect(parseCvDate('2023')).toEqual({ year: 2023, month: null })
    expect(parseCvDate('later')).toBeNull()
  })
})

describe('normalizeExperience: current shape', () => {
  it('reads companies with roles and trims them', () => {
    const out = normalizeExperience([
      {
        id: 'c',
        company: ' Acme ',
        links: [{ label: 'website', url: 'https://acme.test' }, { label: '', url: 'x' }],
        location: 'Example City',
        roles: [{ id: 'r', role: ' Dev ', start: '2020', end: '', skills: ['TS', ''], highlights: ['Did it'] }],
      },
    ])
    expect(out).toEqual([
      {
        id: 'c',
        company: 'Acme',
        links: [{ label: 'website', url: 'https://acme.test' }],
        location: 'Example City',
        roles: [{ id: 'r', role: 'Dev', start: '2020', skills: ['TS'], highlights: ['Did it'] }],
      },
    ])
  })

  it('never merges two companies of the current shape, even when they continue', () => {
    const out = normalizeExperience([
      { company: 'Acme', roles: [{ role: 'B', start: '2021' }] },
      { company: 'Acme', roles: [{ role: 'A', start: '2019', end: '2021' }] },
    ])
    expect(out).toHaveLength(2)
  })

  it('drops untitled roles and empty companies', () => {
    expect(normalizeExperience([{ company: 'Acme', roles: [{ role: '', start: '2020' }] }, 'junk', null])).toEqual([])
  })
})

describe('normalizeExperience: older one-entry-per-role shape', () => {
  it('turns each entry into a company with one role', () => {
    const [c] = normalizeExperience([
      legacy({ id: 'x', location: 'Remote', links: [{ label: 'website', url: 'https://acme.test' }], end: '2022' }),
    ])
    expect(c).toEqual({
      id: 'x',
      company: 'Acme',
      links: [{ label: 'website', url: 'https://acme.test' }],
      location: 'Remote',
      roles: [{ id: 'x', role: 'Dev', start: '2020', end: '2022', highlights: [] }],
    })
  })

  it('merges an unbroken stint at one company, newest first', () => {
    const out = normalizeExperience([
      legacy({ id: 'senior', role: 'Senior', start: '2022 June', end: '2024 May', location: 'Example City' }),
      legacy({ id: 'eng', company: 'acme ', role: 'Engineer', start: '2020 February', end: '2022 June', location: 'Example City' }),
      legacy({ id: 'other', company: 'Other', start: '2015', end: '2017' }),
    ])
    expect(out.map((c) => c.roles.map((r) => r.id))).toEqual([['senior', 'eng'], ['other']])
    expect(out[0]!.company).toBe('Acme')
    expect(out[0]!.location).toBe('Example City')
  })

  it('keeps leaving and coming back as two companies', () => {
    expect(
      roleIds([
        legacy({ id: 'back', start: '2023 May', end: '2025 June' }),
        legacy({ id: 'first', start: '2020 February', end: '2022 June' }),
      ]),
    ).toEqual([['back'], ['first']])
  })

  it('allows a short break or an overlap', () => {
    expect(roleIds([legacy({ id: 'b', start: '2020 March' }), legacy({ id: 'a', start: '2018 May', end: '2020 January' })])).toEqual([
      ['b', 'a'],
    ])
    expect(roleIds([legacy({ id: 'b', start: '2020' }), legacy({ id: 'a', start: '2018', end: '2019' })])).toEqual([['b', 'a']])
  })

  it('does not merge roles listed oldest first, still open, or without a year', () => {
    expect(roleIds([legacy({ id: 'a', start: '2017', end: '2019' }), legacy({ id: 'b', start: '2019', end: '2021' })])).toHaveLength(2)
    expect(roleIds([legacy({ id: 'b', start: '2020' }), legacy({ id: 'a', start: '2018' })])).toHaveLength(2)
    expect(roleIds([legacy({ id: 'b', start: 'later' }), legacy({ id: 'a', start: '2018', end: '2020' })])).toHaveLength(2)
  })

  it('does not merge when location or links would be lost', () => {
    expect(
      roleIds([legacy({ id: 'b', start: '2020', location: 'Example City' }), legacy({ id: 'a', start: '2018', end: '2020', location: 'Other City' })]),
    ).toHaveLength(2)
    expect(
      roleIds([
        legacy({ id: 'b', start: '2020', links: [{ label: 'website', url: 'https://a.test' }] }),
        legacy({ id: 'a', start: '2018', end: '2020', links: [{ label: 'website', url: 'https://b.test' }] }),
      ]),
    ).toHaveLength(2)
  })

  it('fills the company location and links from a merged role that had them', () => {
    const [c] = normalizeExperience([
      legacy({ start: '2020' }),
      legacy({ start: '2018', end: '2020', location: 'Example City', links: [{ label: 'website', url: 'https://a.test' }] }),
    ])
    expect(c!.location).toBe('Example City')
    expect(c!.links).toEqual([{ label: 'website', url: 'https://a.test' }])
  })
})

describe('companySpan', () => {
  it('spans the earliest start to the latest end', () => {
    expect(
      companySpan([
        { role: 'Senior', start: '2022 June', end: '2024 May', highlights: [] },
        { role: 'Engineer', start: '2020 February', end: '2022 June', highlights: [] },
      ]),
    ).toEqual({ start: '2020 February', end: '2024 May' })
  })

  it('stays open while any role is current', () => {
    expect(
      companySpan([
        { role: 'B', start: '2022', highlights: [] },
        { role: 'A', start: '2020', end: '2022', highlights: [] },
      ]),
    ).toEqual({ start: '2020' })
  })

  it('falls back to list order when dates have no year', () => {
    expect(
      companySpan([
        { role: 'B', start: 'later', end: 'now', highlights: [] },
        { role: 'A', start: 'earlier', end: 'then', highlights: [] },
      ]),
    ).toEqual({ start: 'earlier', end: 'now' })
  })
})
