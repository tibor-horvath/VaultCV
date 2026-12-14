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
    experience: [{ _id: 'a', company: 'Contoso', role: 'Dev', start: '2020', end: '2022', location: 'Remote' }],
    publicExperience: [
      { company: true, role: true, start: true, end: false, location: false, links: false, skills: false, highlights: false },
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
    expect(out.experience).toEqual([{ company: 'Contoso', role: 'Dev', start: '2020' }])
    expect(out.sectionOrder).toEqual(['experience', 'skillsLanguages'])
  })

  it('drops an experience row whose core fields are not all public', () => {
    const out = buildPublicPayload(
      input({
        publicExperience: [
          { company: true, role: false, start: true, end: true, location: true, links: false, skills: false, highlights: false },
        ],
      }),
    )
    expect(out.experience).toBeUndefined()
  })
})
