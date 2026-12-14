import type { CvEducation, CvExperience, CvRole } from '../types/cv'

const SEP = '\u0001'

export function stableExperienceKey(x: CvExperience): string {
  if (x.id != null && x.id !== '') return x.id
  const first = x.roles[0]
  return ['exp', x.company, first?.role ?? '', first?.start ?? '', x.location ?? ''].join(SEP)
}

export function stableRoleKey(companyKey: string, r: CvRole): string {
  if (r.id != null && r.id !== '') return r.id
  return [companyKey, 'role', r.role, r.start, r.end ?? ''].join(SEP)
}

export function stableEducationKey(e: CvEducation): string {
  if (e.id != null && e.id !== '') return e.id
  return [
    'edu',
    e.school,
    e.degree ?? '',
    e.field ?? '',
    e.program,
    e.start ?? '',
    e.end ?? '',
    e.location ?? '',
  ].join(SEP)
}

/** Keys for highlight `<li>` siblings under a stable parent row key. */
export function highlightChildKey(parentRowKey: string, index: number): string {
  return `${parentRowKey}::h::${index}`
}
