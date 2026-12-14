import type { SectionKey } from '../../lib/sectionOrder'
import type {
  AwardRow,
  CredentialRow,
  EducationRow,
  ExperienceRow,
  LinkRow,
  ProjectRow,
  PublicBasicsFlags,
  PublicEducationFlags,
  PublicExperienceFlags,
  PublicProjectFlags,
  PublicSectionsFlags,
} from './types'
import { asString } from './utils'

/** Everything in the editor that decides what the public CV shows. */
export type PublicPayloadInput = {
  basics: { name: string; headline: string; location: string; summary: string; photoAlt: string }
  hasProfileImage: boolean
  publicBasics: PublicBasicsFlags
  skills: string[]
  languages: string[]
  hobbiesInterests: string[]
  awards: AwardRow[]
  publicSections: PublicSectionsFlags
  sectionOrder: SectionKey[]
  links: LinkRow[]
  credentials: CredentialRow[]
  experience: ExperienceRow[]
  publicExperience: PublicExperienceFlags[]
  education: EducationRow[]
  publicEducation: PublicEducationFlags[]
  projects: ProjectRow[]
  publicProjects: PublicProjectFlags[]
}

/** Trims award rows and drops the ones without a title, as both the private and public CV store them. */
export function cleanAwards(awards: AwardRow[]) {
  return awards
    .filter((a) => (a.title ?? '').trim())
    .map((a) => ({
      title: (a.title ?? '').trim(),
      ...(a.issuer?.trim() ? { issuer: a.issuer.trim() } : {}),
      ...(a.year?.trim() ? { year: a.year.trim() } : {}),
    }))
}

/**
 * Builds the public CV JSON from the editor's draft: only fields switched to public, and only rows complete enough to
 * show. Save stores exactly this, and the editor's live preview renders it, so the two can't drift apart.
 */
export function buildPublicPayload(input: PublicPayloadInput): Record<string, unknown> {
  const {
    hasProfileImage,
    publicBasics,
    publicSections,
    sectionOrder,
    links,
    credentials,
    experience,
    publicExperience,
    education,
    publicEducation,
    projects,
    publicProjects,
  } = input
  const nextBasics = {
    name: input.basics.name.trim(),
    headline: input.basics.headline.trim(),
    location: input.basics.location.trim(),
    summary: input.basics.summary.trim(),
    photoAlt: input.basics.photoAlt.trim(),
  }
  const nextSkills = input.skills.filter(Boolean)
  const nextLanguages = input.languages.filter(Boolean)
  const nextHobbies = input.hobbiesInterests.filter(Boolean)
  const nextAwardsOut = cleanAwards(input.awards)
  const publicNext: Record<string, unknown> = {}

  const publicBasicsObj: Record<string, unknown> = {}
  if (publicBasics.name) publicBasicsObj.name = asString(nextBasics.name)
  if (publicBasics.headline) publicBasicsObj.headline = asString(nextBasics.headline)
  if (publicBasics.location && asString(nextBasics.location).trim()) publicBasicsObj.location = asString(nextBasics.location).trim()
  if (publicBasics.summary && asString(nextBasics.summary).trim()) publicBasicsObj.summary = asString(nextBasics.summary).trim()
  if (publicBasics.photo && asString(nextBasics.photoAlt).trim()) publicBasicsObj.photoAlt = asString(nextBasics.photoAlt).trim()
  if (publicBasics.photo && hasProfileImage) publicBasicsObj.photoUrl = '/api/public-profile/image'
  if (Object.keys(publicBasicsObj).length) publicNext.basics = publicBasicsObj

  if (publicSections.skills) publicNext.skills = nextSkills
  if (publicSections.languages) publicNext.languages = nextLanguages
  if (publicSections.hobbiesInterests) publicNext.hobbiesInterests = nextHobbies
  if (publicSections.honorsAwards && nextAwardsOut.length) publicNext.awards = nextAwardsOut
  publicNext.sectionOrder = sectionOrder

  const publicLinksOut = links
    .map((l) => {
      if (!l.isPublic) return null
      const label = (l.label ?? '').trim()
      const url = (l.url ?? '').trim()
      if (!label || !url) return null
      return { label, url }
    })
    .filter(Boolean)
  if (publicLinksOut.length) publicNext.links = publicLinksOut

  const publicCredOut = credentials
    .map((c) => {
      if (!c.isPublic) return null
      const issuer = (c.issuer ?? '').trim()
      const label = (c.label ?? '').trim()
      const url = (c.url ?? '').trim()
      if (!issuer || !label) return null
      return url ? { issuer, label, url } : { issuer, label }
    })
    .filter(Boolean)
  if (publicCredOut.length) publicNext.credentials = publicCredOut

  const publicExpOut = experience
    .map((e, idx) => {
      const flags = publicExperience[idx]
      if (!flags) return null
      if (!flags.company || !flags.role || !flags.start) return null
      const company = (e.company ?? '').trim()
      const role = (e.role ?? '').trim()
      const start = (e.start ?? '').trim()
      if (!company || !role || !start) return null
      const out: Record<string, unknown> = { company, role, start }
      if (flags.end && (e.end ?? '').trim()) out.end = (e.end ?? '').trim()
      if (flags.location && (e.location ?? '').trim()) out.location = (e.location ?? '').trim()
      if (flags.links) {
        const links = (e.links ?? [])
          .map((link) => ({ label: (link.label ?? '').trim(), url: (link.url ?? '').trim() }))
          .filter((link) => link.label && link.url)
        if (links.length) out.links = links
      }
      if (flags.skills && (e.skills ?? []).length) out.skills = (e.skills ?? []).filter(Boolean)
      if (flags.highlights && (e.highlights ?? []).length) out.highlights = (e.highlights ?? []).filter(Boolean)
      return out
    })
    .filter(Boolean)
  if (publicExpOut.length) publicNext.experience = publicExpOut

  const publicEduOut = education
    .map((e, idx) => {
      const flags = publicEducation[idx]
      if (!flags) return null
      if (!flags.school) return null
      const school = (e.school ?? '').trim()
      if (!school) return null
      const out: Record<string, unknown> = { school }
      if (flags.program && (e.program ?? '').trim()) out.program = (e.program ?? '').trim()
      if (flags.schoolUrl && (e.schoolUrl ?? '').trim()) out.schoolUrl = (e.schoolUrl ?? '').trim()
      if (flags.degree && (e.degree ?? '').trim()) out.degree = (e.degree ?? '').trim()
      if (flags.field && (e.field ?? '').trim()) out.field = (e.field ?? '').trim()
      if (flags.start && (e.start ?? '').trim()) out.start = (e.start ?? '').trim()
      if (flags.end && (e.end ?? '').trim()) out.end = (e.end ?? '').trim()
      if (flags.location && (e.location ?? '').trim()) out.location = (e.location ?? '').trim()
      if (flags.highlights && (e.highlights ?? []).length) out.highlights = (e.highlights ?? []).filter(Boolean)
      return out
    })
    .filter(Boolean)
  if (publicEduOut.length) publicNext.education = publicEduOut

  const publicProjOut = projects
    .map((p, idx) => {
      const flags = publicProjects[idx]
      if (!flags?.name) return null
      const name = (p.name ?? '').trim()
      if (!name) return null
      const out: Record<string, unknown> = { name }
      if (flags.description && (p.description ?? '').trim()) out.description = (p.description ?? '').trim()
      if (flags.tags && (p.tags ?? []).length) out.tags = (p.tags ?? []).filter(Boolean)
      return out
    })
    .filter(Boolean)
  if (publicProjOut.length) publicNext.projects = publicProjOut

  return publicNext
}
