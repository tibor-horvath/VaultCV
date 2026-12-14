import type { CvExperience, CvLink, CvRole } from '../types/cv'

/**
 * Experience is stored as companies, each with its roles (newest first). This module reads that
 * shape, upgrades the older one-entry-per-role shape on the fly, and works out a company's span.
 *
 * Upgrading merges old neighbouring entries into one company only when they are clearly one stint:
 * the same company name, newest first, the newer role starting when the older one ended, and no
 * conflicting location or links. Anything else stays a company of its own, so no data is lost and
 * someone who left and came back keeps two entries.
 */

/** Longest break between two roles that still counts as one stint, when both dates carry a month. */
const MAX_GAP_MONTHS = 2
/** The same, when a date has only a year: "2019" to "2020" may be December to January. */
const MAX_GAP_YEARS = 1

type Obj = Record<string, unknown>

function asObject(v: unknown): Obj {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {}
}

function str(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

function strArray(v: unknown): string[] {
  return Array.isArray(v) ? v.map(str).filter(Boolean) : []
}

function links(v: unknown): CvLink[] {
  if (!Array.isArray(v)) return []
  return v
    .map(asObject)
    .map((o) => ({ label: str(o.label), url: str(o.url) }))
    .filter((l) => l.label && l.url)
}

/** Company names compare without case, surrounding spaces or doubled inner spaces. */
export function companyKey(company: string | undefined): string {
  return (company ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

export function isSameCompany(a: string | undefined, b: string | undefined): boolean {
  const key = companyKey(a)
  return key !== '' && key === companyKey(b)
}

/** Month-name prefixes in the CV's languages (English, German, Hungarian), lower case, accents kept. */
const MONTH_PREFIXES: [string, number][] = [
  ['jan', 1], ['feb', 2], ['mar', 3], ['mär', 3], ['már', 3], ['apr', 4], ['ápr', 4],
  ['may', 5], ['mai', 5], ['máj', 5], ['jun', 6], ['jún', 6], ['jul', 7], ['júl', 7], ['aug', 8],
  ['sep', 9], ['szep', 9], ['okt', 10], ['oct', 10], ['nov', 11], ['dec', 12], ['dez', 12],
]

type PartialDate = { year: number; month: number | null }

/** Reads "2019", "2019 April", "April 2019", "2019. április", "2019-04", "04/2019". Null when there is no year. */
export function parseCvDate(value: string | undefined): PartialDate | null {
  const text = (value ?? '').trim().toLocaleLowerCase()
  const yearMatch = /\b(\d{4})\b/.exec(text)
  if (!yearMatch) return null
  const year = Number(yearMatch[1])

  const numeric = /\b\d{4}[-./](\d{1,2})\b/.exec(text) ?? /\b(\d{1,2})[-./]\d{4}\b/.exec(text)
  if (numeric) {
    const month = Number(numeric[1])
    if (month >= 1 && month <= 12) return { year, month }
  }
  for (const word of text.match(/\p{L}+/gu) ?? []) {
    const hit = MONTH_PREFIXES.find(([prefix]) => word.startsWith(prefix))
    if (hit) return { year, month: hit[1] }
  }
  return { year, month: null }
}

/** Compares two dates by year, then by month when both carry one. */
function compareDates(a: PartialDate, b: PartialDate): number {
  if (a.year !== b.year) return a.year - b.year
  if (a.month != null && b.month != null) return a.month - b.month
  return 0
}

/**
 * True when `older` (listed right after `newer`) ends where `newer` begins. Overlap is allowed (two
 * roles can run side by side for a while); a gap, a reversed order or an unreadable date is not.
 */
export function isContinuation(newer: { start?: string }, older: { start?: string; end?: string }): boolean {
  const olderStart = parseCvDate(older.start)
  const olderEnd = parseCvDate(older.end)
  const newerStart = parseCvDate(newer.start)
  if (!olderStart || !olderEnd || !newerStart) return false
  if (compareDates(newerStart, olderStart) < 0) return false

  if (olderEnd.month != null && newerStart.month != null) {
    const gap = newerStart.year * 12 + newerStart.month - (olderEnd.year * 12 + olderEnd.month)
    return gap <= MAX_GAP_MONTHS
  }
  return newerStart.year - olderEnd.year <= MAX_GAP_YEARS
}

function readRole(o: Obj): CvRole {
  const end = str(o.end)
  const skills = strArray(o.skills)
  return {
    ...(str(o.id) ? { id: str(o.id) } : {}),
    role: str(o.role),
    start: str(o.start),
    ...(end ? { end } : {}),
    ...(skills.length ? { skills } : {}),
    highlights: strArray(o.highlights),
  }
}

function readCompany(o: Obj, roles: CvRole[]): CvExperience {
  const location = str(o.location)
  const companyLinks = links(o.links)
  return {
    ...(str(o.id) ? { id: str(o.id) } : {}),
    company: str(o.company),
    ...(companyLinks.length ? { links: companyLinks } : {}),
    ...(location ? { location } : {}),
    roles,
  }
}

function sameLinks(a: CvLink[] | undefined, b: CvLink[] | undefined): boolean {
  const key = (l: CvLink[] | undefined) => JSON.stringify((l ?? []).map((x) => [x.label, x.url]))
  return key(a) === key(b)
}

/** An old entry joins the company above it only when nothing about the company would be lost. */
function canMerge(prev: CvExperience, next: CvExperience): boolean {
  if (!isSameCompany(prev.company, next.company)) return false
  if (prev.location && next.location && prev.location !== next.location) return false
  if (prev.links?.length && next.links?.length && !sameLinks(prev.links, next.links)) return false
  const newer = prev.roles[prev.roles.length - 1]
  const older = next.roles[0]
  return Boolean(newer && older && isContinuation(newer, older))
}

/**
 * Reads stored experience in either shape into companies with roles. Roles without a title, and
 * companies left with no role, are dropped, as the editor never saves them.
 */
export function normalizeExperience(input: unknown): CvExperience[] {
  if (!Array.isArray(input)) return []
  const out: CvExperience[] = []
  let prevWasLegacy = false
  for (const raw of input) {
    const o = asObject(raw)
    if (Array.isArray(o.roles)) {
      const roles = o.roles.map(asObject).map(readRole).filter((r) => r.role)
      if (roles.length) out.push(readCompany(o, roles))
      prevWasLegacy = false
      continue
    }
    const role = readRole(o)
    if (!role.role) continue
    const entry = readCompany(o, [role])
    const prev = out[out.length - 1]
    if (prev && prevWasLegacy && canMerge(prev, entry)) {
      prev.roles.push(role)
      if (!prev.location && entry.location) prev.location = entry.location
      if (!prev.links?.length && entry.links?.length) prev.links = entry.links
    } else {
      out.push(entry)
    }
    prevWasLegacy = true
  }
  return out
}

/**
 * The span of a company's roles: the earliest start to the latest end, or open while any role is
 * current. Dates are free text, so they are compared by year and month where they have one, and by
 * list order (newest first) where they don't.
 */
export function companySpan(roles: CvRole[]): { start: string; end?: string } {
  if (!roles.length) return { start: '' }
  const last = roles[roles.length - 1]!
  let start = last.start
  let startDate = parseCvDate(start)
  for (const r of roles) {
    const d = parseCvDate(r.start)
    if (d && (!startDate || compareDates(d, startDate) < 0)) {
      start = r.start
      startDate = d
    }
  }
  if (roles.some((r) => !(r.end ?? '').trim())) return { start }

  let end = roles[0]!.end
  let endDate = parseCvDate(end)
  for (const r of roles) {
    const d = parseCvDate(r.end)
    if (d && (!endDate || compareDates(d, endDate) > 0)) {
      end = r.end
      endDate = d
    }
  }
  return { start, end }
}

/** A CV as read from storage, with its experience in the current shape. */
export function withNormalizedExperience<T extends { experience?: unknown }>(cv: T): T & { experience?: CvExperience[] } {
  if (cv.experience === undefined) return cv as T & { experience?: CvExperience[] }
  return { ...cv, experience: normalizeExperience(cv.experience) }
}
