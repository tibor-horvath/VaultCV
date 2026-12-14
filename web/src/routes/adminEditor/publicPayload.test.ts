import { describe, expect, it } from 'vitest'
import { buildPublicPayload, type PublicPayloadInput } from './publicPayload'

function input(overrides: Partial<PublicPayloadInput> = {}): PublicPayloadInput {
  return {
    basics: { name: ' Ada ', headline: 'Engineer', location: 'Budapest', summary: 'Hello', photoAlt: '' },
    hasProfileImage: false,
    publicBasics: { name: true, headline: true, location: false, summary: false, photo: false },
    skills: ['TypeScript', ''],
    languages: ['English'],
    hobbiesInterests: [],
    awards: [],
    publicSections: { skills: true, languages: false, hobbiesInterests: false, honorsAwards: false },
    sectionOrder: ['experience', 'skillsLanguages'],
    links: [],
    credentials: [],
    experience: [
      {
        _id: 'a',
        company: 'Contoso',
        location: 'Remote',
        roles: [
          { _id: 'r2', role: 'Lead', start: '2022', end: '' },
          { _id: 'r1', role: 'Dev', start: '2020', end: '2022' },
        ],
      },
    ],
    publicExperience: [
      {
        company: true,
        links: false,
        location: false,
        roles: [
          { role: false, start: true, end: false, skills: false, highlights: false },
          { role: true, start: true, end: false, skills: false, highlights: false },
        ],
      },
    ],
    education: [],
    publicEducation: [],
    projects: [],
    publicProjects: [],
    ...overrides,
  }
}

describe('buildPublicPayload', () => {
  it('keeps only fields switched to public, trimmed', () => {
    const out = buildPublicPayload(input())
    expect(out.basics).toEqual({ name: 'Ada', headline: 'Engineer' })
    expect(out.skills).toEqual(['TypeScript'])
    expect(out.languages).toBeUndefined()
    // The lead role's title is private, so only the developer role is shown.
    expect(out.experience).toEqual([{ company: 'Contoso', roles: [{ role: 'Dev', start: '2020', highlights: [] }] }])
    expect(out.sectionOrder).toEqual(['experience', 'skillsLanguages'])
  })

  it('drops a company whose name is private, with all its roles', () => {
    const out = buildPublicPayload(
      input({
        publicExperience: [
          {
            company: false,
            links: false,
            location: true,
            roles: [
              { role: true, start: true, end: true, skills: false, highlights: false },
              { role: true, start: true, end: true, skills: false, highlights: false },
            ],
          },
        ],
      }),
    )
    expect(out.experience).toBeUndefined()
  })

  it('drops a company with no role whose title and start are both public', () => {
    const out = buildPublicPayload(
      input({
        publicExperience: [
          {
            company: true,
            links: false,
            location: true,
            roles: [
              { role: true, start: false, end: true, skills: false, highlights: false },
              { role: false, start: true, end: true, skills: false, highlights: false },
            ],
          },
        ],
      }),
    )
    expect(out.experience).toBeUndefined()
  })
})
