/**
 * Reads the notices file the build writes next to the site (`/third-party-notices.txt`,
 * `scripts/generate-third-party-notices.mjs`) for the licenses page. The text file stays the one
 * source: the page only splits it into entries, so nothing of it lands in the JS bundle.
 *
 * File shape: an intro, then sections joined by a blank line, a rule of 80 dashes and a blank line.
 * The first section after the intro is VaultCV's own license, then the extra assets (fonts), then
 * one per npm package, whose head is `<name> <version>`, `License: <id>` and optionally `Source: <url>`.
 */

export const NOTICES_FILE = 'third-party-notices.txt'

const RULE = `\n\n${'-'.repeat(80)}\n\n`
const INTRO_HEADING = 'THIRD-PARTY NOTICES'

export type NoticeKind = 'project' | 'asset' | 'package'

export type NoticeEntry = {
  kind: NoticeKind
  /** Package name, or the label of the project or asset ("Inter font"). */
  name: string
  /** Empty for the project and assets. */
  version: string
  /** SPDX id or expression as declared; for the project and assets, read from the text when known. */
  license: string
  /** An http(s) link to the package's home, when it declares one that can be linked. */
  sourceUrl?: string
  /** The license text as the package ships it. */
  text: string
}

/** The site's own copy of the file, under the base path a demo may be hosted at. */
export function noticesUrl(): string {
  return `${import.meta.env.BASE_URL}${NOTICES_FILE}`
}

/** `git://github.com/a/b.git` and `git+https://…` become a browsable https link; anything else is dropped. */
export function toSourceHref(raw: string | undefined): string | undefined {
  const value = (raw ?? '').trim().replace(/^git\+/, '').replace(/^git:\/\//, 'https://')
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return undefined
  return value.replace(/\.git$/, '')
}

function licenseFromText(text: string): string {
  if (/^MIT License/m.test(text)) return 'MIT'
  if (/SIL Open Font License,? Version 1\.1/i.test(text)) return 'OFL-1.1'
  return ''
}

/** Splits `name version` at the last space, so scoped names like `@react-pdf/font 4.2.0` stay whole. */
function splitNameVersion(title: string): { name: string; version: string } {
  const at = title.lastIndexOf(' ')
  return at > 0 ? { name: title.slice(0, at), version: title.slice(at + 1) } : { name: title, version: '' }
}

/** `Inter font (web/src/assets/fonts)` reads as `Inter font`: the path is for maintainers. */
function assetName(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, '').trim() || label
}

/**
 * The entries of a notices file, in file order. Returns null when the text is not a notices file,
 * as when a dev server or host answers the request with the app's index.html.
 */
export function parseThirdPartyNotices(raw: string): NoticeEntry[] | null {
  const content = raw.replace(/\r\n/g, '\n').trim()
  if (!content.startsWith(INTRO_HEADING)) return null

  const [, ...sections] = content.split(RULE)
  const entries: NoticeEntry[] = []

  sections.forEach((section, index) => {
    const lines = section.split('\n')
    const title = lines[0]?.trim() ?? ''
    if (!title) return

    const licenseLine = lines[1]?.startsWith('License: ') ? lines[1] : undefined
    if (!licenseLine) {
      const text = lines.slice(1).join('\n').trim()
      entries.push({
        kind: index === 0 ? 'project' : 'asset',
        name: index === 0 ? title : assetName(title),
        version: '',
        license: licenseFromText(text),
        text,
      })
      return
    }

    const sourceLine = lines[2]?.startsWith('Source: ') ? lines[2] : undefined
    const headLength = sourceLine ? 3 : 2
    const { name, version } = splitNameVersion(title)
    entries.push({
      kind: 'package',
      name,
      version,
      license: licenseLine.slice('License: '.length).trim(),
      sourceUrl: toSourceHref(sourceLine?.slice('Source: '.length)),
      text: lines.slice(headLength).join('\n').trim(),
    })
  })

  return entries
}

/** `(MPL-2.0 OR Apache-2.0)` reads as `MPL-2.0 or Apache-2.0`. */
export function displayLicense(license: string): string {
  return license.replace(/^\((.*)\)$/, '$1').replace(/ OR /g, ' or ').replace(/ AND /g, ' and ')
}

export type LicenseFilter = { id: string; count: number }

/** Shared by at least this many packages, a license gets its own filter; the rest go under Other. */
const OWN_FILTER_MIN = 2

export const OTHER_FILTER = 'other'

/** The filters for a package list: licenses that several packages share, most common first, then Other. */
export function licenseFilters(packages: NoticeEntry[]): LicenseFilter[] {
  const counts = new Map<string, number>()
  for (const p of packages) counts.set(p.license, (counts.get(p.license) ?? 0) + 1)
  const own = [...counts]
    .filter(([, count]) => count >= OWN_FILTER_MIN)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id, count]) => ({ id, count }))
  const ownIds = new Set(own.map((f) => f.id))
  const other = packages.filter((p) => !ownIds.has(p.license)).length
  return other ? [...own, { id: OTHER_FILTER, count: other }] : own
}

/** Whether a package belongs under a filter from `licenseFilters`; `null` is All. */
export function matchesFilter(entry: NoticeEntry, filter: string | null, filters: LicenseFilter[]): boolean {
  if (!filter) return true
  if (filter !== OTHER_FILTER) return entry.license === filter
  return !filters.some((f) => f.id !== OTHER_FILTER && f.id === entry.license)
}
