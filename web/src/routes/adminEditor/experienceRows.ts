import type { CvExperience } from '../../types/cv'
import type { ExperienceRow, PublicExperienceFlags, PublicRoleFlags, RoleRow } from './types'

/** Experience helpers for the editor: blank rows, flag counts, and conversion from the stored shape. */

export const PRIVATE_ROLE_FLAGS: PublicRoleFlags = { role: false, start: false, end: false, skills: false, highlights: false }

export function emptyRole(): RoleRow {
  return { _id: crypto.randomUUID(), role: '', start: '', end: '', skills: [], highlights: [] }
}

export function emptyCompany(): { row: ExperienceRow; flags: PublicExperienceFlags } {
  return {
    row: { _id: crypto.randomUUID(), company: '', links: [], roles: [emptyRole()] },
    flags: { company: false, links: false, location: false, roles: [{ ...PRIVATE_ROLE_FLAGS }] },
  }
}

/** True when anything in the company, or any of its roles, is switched to public. */
export function hasAnyExperienceFlag(flags: PublicExperienceFlags | undefined): boolean {
  if (!flags) return false
  return flags.company || flags.links || flags.location || flags.roles.some((r) => Object.values(r).some(Boolean))
}

/** Public switches set, out of all of them, for the entry card's summary. */
export function countExperienceFlags(flags: PublicExperienceFlags | undefined): { publicCount: number; total: number } {
  if (!flags) return { publicCount: 0, total: 0 }
  const values = [flags.company, flags.links, flags.location, ...flags.roles.flatMap((r) => Object.values(r))]
  return { publicCount: values.filter(Boolean).length, total: values.length }
}

export function rowsFromExperience(experience: CvExperience[]): ExperienceRow[] {
  return experience.map((x) => ({
    _id: crypto.randomUUID(),
    company: x.company,
    links: (x.links ?? []).map((l) => ({ label: l.label, url: l.url })),
    ...(x.location ? { location: x.location } : {}),
    roles: x.roles.map((r) => ({
      _id: crypto.randomUUID(),
      role: r.role,
      start: r.start,
      end: r.end ?? '',
      skills: r.skills ?? [],
      highlights: r.highlights ?? [],
    })),
  }))
}

function roleMatchKey(company: string, role: string, start: string) {
  return `${company.trim().toLocaleLowerCase()}|${role.trim()}|${start.trim()}`
}

/**
 * The public switches for the private CV's companies, read back from what the public CV shows. A
 * role is matched by company, title and start, which the public CV always carries; its end may be
 * hidden, so it is not part of the match.
 */
export function flagsFromPublicExperience(privateExp: CvExperience[], publicExp: CvExperience[]): PublicExperienceFlags[] {
  const byRole = new Map<string, { company: CvExperience; role: CvExperience['roles'][number] }>()
  for (const company of publicExp) {
    for (const role of company.roles) byRole.set(roleMatchKey(company.company, role.role, role.start), { company, role })
  }
  return privateExp.map((x) => {
    const matches = x.roles.map((r) => byRole.get(roleMatchKey(x.company, r.role, r.start)) ?? null)
    const publicCompany = matches.find(Boolean)?.company
    return {
      company: Boolean(publicCompany),
      links: Boolean(publicCompany?.links?.length),
      location: Boolean(publicCompany?.location),
      roles: matches.map((m) =>
        m
          ? {
              role: true,
              start: true,
              end: Boolean(m.role.end),
              skills: Boolean(m.role.skills?.length),
              highlights: Boolean(m.role.highlights.length),
            }
          : { ...PRIVATE_ROLE_FLAGS },
      ),
    }
  })
}

/** The private CV's experience as saved: trimmed, untitled roles and companies without roles left out. */
export function experienceForSave(rows: ExperienceRow[]): CvExperience[] {
  return rows
    .map((e) => {
      const links = (e.links ?? [])
        .map((l) => ({ label: (l.label ?? '').trim(), url: (l.url ?? '').trim() }))
        .filter((l) => l.label && l.url)
      const location = (e.location ?? '').trim()
      return {
        company: e.company.trim(),
        ...(links.length ? { links } : {}),
        ...(location ? { location } : {}),
        roles: e.roles
          .filter((r) => r.role.trim())
          .map((r) => {
            const skills = (r.skills ?? []).map((v) => v.trim()).filter(Boolean)
            return {
              role: r.role.trim(),
              start: r.start.trim(),
              ...(r.end.trim() ? { end: r.end.trim() } : {}),
              ...(skills.length ? { skills } : {}),
              highlights: (r.highlights ?? []).map((v) => v.trim()).filter(Boolean),
            }
          }),
      }
    })
    .filter((e) => e.company && e.roles.length)
}

/**
 * The public CV's experience: a company appears when its name is public and at least one of its
 * roles has a public title and start; each role then shows only its public parts.
 */
export function experienceForPublic(rows: ExperienceRow[], flags: PublicExperienceFlags[]): CvExperience[] {
  const out: CvExperience[] = []
  rows.forEach((e, idx) => {
    const f = flags[idx]
    const company = (e.company ?? '').trim()
    if (!f?.company || !company) return
    const roles = e.roles
      .map((r, ri) => {
        const rf = f.roles[ri]
        const role = (r.role ?? '').trim()
        const start = (r.start ?? '').trim()
        if (!rf?.role || !rf.start || !role || !start) return null
        const skills = (r.skills ?? []).map((v) => v.trim()).filter(Boolean)
        const highlights = (r.highlights ?? []).map((v) => v.trim()).filter(Boolean)
        return {
          role,
          start,
          ...(rf.end && r.end.trim() ? { end: r.end.trim() } : {}),
          ...(rf.skills && skills.length ? { skills } : {}),
          highlights: rf.highlights ? highlights : [],
        }
      })
      .filter((r): r is NonNullable<typeof r> => Boolean(r))
    if (!roles.length) return
    const links = (e.links ?? [])
      .map((l) => ({ label: (l.label ?? '').trim(), url: (l.url ?? '').trim() }))
      .filter((l) => l.label && l.url)
    const location = (e.location ?? '').trim()
    out.push({
      company,
      ...(f.links && links.length ? { links } : {}),
      ...(f.location && location ? { location } : {}),
      roles,
    })
  })
  return out
}
