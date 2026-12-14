import { describe, expect, it } from 'vitest'
import type { CvExperience } from '../../types/cv'
import {
  countExperienceFlags,
  experienceForSave,
  flagsFromPublicExperience,
  hasAnyExperienceFlag,
  rowsFromExperience,
} from './experienceRows'
import type { ExperienceRow, PublicExperienceFlags } from './types'

const privateExp: CvExperience[] = [
  {
    company: 'Példa Szoftver Kft.',
    links: [{ label: 'website', url: 'https://pelda.test' }],
    location: 'Example City',
    roles: [
      { role: 'Lead Engineer', start: '2022 June', end: '2024 May', skills: ['Java'], highlights: ['Led the team'] },
      { role: 'Software Engineer', start: '2020 February', end: '2022 June', highlights: ['Tested it'] },
    ],
  },
]

describe('flagsFromPublicExperience', () => {
  it('reads company and per-role switches back from the public CV', () => {
    const publicExp: CvExperience[] = [
      {
        company: 'Példa Szoftver Kft.',
        location: 'Example City',
        // End hidden: the role still matches by company, title and start.
        roles: [{ role: 'Lead Engineer', start: '2022 June', highlights: ['Led the team'] }],
      },
    ]
    expect(flagsFromPublicExperience(privateExp, publicExp)).toEqual([
      {
        company: true,
        links: false,
        location: true,
        roles: [
          { role: true, start: true, end: false, skills: false, highlights: true },
          { role: false, start: false, end: false, skills: false, highlights: false },
        ],
      },
    ])
  })

  it('leaves everything private when the public CV has no such company', () => {
    const [flags] = flagsFromPublicExperience(privateExp, [])
    expect(hasAnyExperienceFlag(flags)).toBe(false)
    expect(countExperienceFlags(flags)).toEqual({ publicCount: 0, total: 13 })
  })
})

describe('rowsFromExperience / experienceForSave', () => {
  it('round-trips the stored shape', () => {
    expect(experienceForSave(rowsFromExperience(privateExp))).toEqual(privateExp)
  })

  it('drops untitled roles and companies left without a role or a name', () => {
    const rows: ExperienceRow[] = [
      { _id: '1', company: ' Acme ', roles: [{ _id: 'a', role: ' Dev ', start: '2020', end: '' }, { _id: 'b', role: '', start: '2019', end: '' }] },
      { _id: '2', company: 'Empty', roles: [{ _id: 'c', role: '  ', start: '', end: '' }] },
      { _id: '3', company: '', roles: [{ _id: 'd', role: 'Dev', start: '2020', end: '' }] },
    ]
    expect(experienceForSave(rows)).toEqual([{ company: 'Acme', roles: [{ role: 'Dev', start: '2020', highlights: [] }] }])
  })
})

describe('countExperienceFlags', () => {
  it('counts company switches and every role switch', () => {
    const flags: PublicExperienceFlags = {
      company: true,
      links: false,
      location: true,
      roles: [{ role: true, start: true, end: false, skills: false, highlights: false }],
    }
    expect(countExperienceFlags(flags)).toEqual({ publicCount: 4, total: 8 })
  })
})
