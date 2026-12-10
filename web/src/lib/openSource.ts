import type { CvOpenSourceRepo, CvProject } from '../types/cv'

/**
 * Helpers for the Projects section's Open source group: GitHub repositories the owner picked,
 * served by `/api/cv` with GitHub's current data.
 */

const GITHUB_ORIGIN = 'https://github.com/'
const NUGET_ORIGIN = 'https://www.nuget.org/packages/'

/** Only links to the two hosts this group is about are ever rendered. */
export function safeRepoHref(url: string | undefined, kind: 'github' | 'nuget'): string | undefined {
  const value = (url ?? '').trim()
  return value.startsWith(kind === 'github' ? GITHUB_ORIGIN : NUGET_ORIGIN) ? value : undefined
}

/** Keeps the repos the UI can show: a name and a GitHub link at the least. */
export function visibleOpenSourceRepos(repos: CvOpenSourceRepo[] | undefined): CvOpenSourceRepo[] {
  return (repos ?? []).filter((r) => r && typeof r.name === 'string' && r.name.trim() && safeRepoHref(r.url, 'github'))
}

/** `https://github.com/Owner/Repo.git/` and `http://www.github.com/owner/repo` compare equal. */
export function normalizeRepoUrl(url: string): string {
  return url
    .trim()
    .toLowerCase()
    .replace(/^http:\/\//, 'https://')
    .replace('://www.github.com/', '://github.com/')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '')
    .replace(/\.git$/, '')
}

/**
 * A hand-written project that links to a repository already shown in the Open source group would
 * appear twice; the generated card wins.
 */
export function withoutRepoDuplicates(projects: CvProject[] | undefined, repos: CvOpenSourceRepo[]): CvProject[] {
  const repoUrls = new Set(repos.map((r) => normalizeRepoUrl(r.url)))
  return (projects ?? []).filter((p) => !(p.links ?? []).some((l) => repoUrls.has(normalizeRepoUrl(l.url ?? ''))))
}

/** "Oct 2024" in the CV's language; empty when the date is missing or unreadable. */
export function formatRepoSince(createdAt: string | undefined, locale: string): string {
  if (!createdAt) return ''
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return ''
  try {
    return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
  } catch {
    return new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
  }
}

export function formatPercent(percent: number): string {
  return `${Number.isInteger(percent) ? percent : percent.toFixed(1)}%`
}

/** GitHub's linguist colours for common languages; anything else gets a neutral grey. */
const LANGUAGE_COLORS: Record<string, string> = {
  'C#': '#178600',
  'C++': '#f34b7d',
  C: '#555555',
  CSS: '#663399',
  Dart: '#00B4AB',
  Dockerfile: '#384d54',
  Go: '#00ADD8',
  HTML: '#e34c26',
  Java: '#b07219',
  JavaScript: '#f1e05a',
  Kotlin: '#A97BFF',
  PHP: '#4F5D95',
  PowerShell: '#012456',
  Python: '#3572A5',
  Ruby: '#701516',
  Rust: '#dea584',
  SCSS: '#c6538c',
  Shell: '#89e051',
  Swift: '#F05138',
  TypeScript: '#3178c6',
  Vue: '#41b883',
  Bicep: '#519aba',
}

export function languageColor(name: string): string | undefined {
  return LANGUAGE_COLORS[name]
}

/**
 * The Modern PDF's ledger column, one fact a line: main language (no share), license, since.
 * Missing facts are left out.
 */
export function repoFacts(repo: CvOpenSourceRepo, opts: { locale: string; otherLabel: string; sinceTemplate: string }): string[] {
  const facts: string[] = []
  const main = repo.languages?.[0]?.name
  if (main) facts.push(main === 'Other' ? opts.otherLabel : main)
  if (repo.license) facts.push(repo.license)
  const since = formatRepoSince(repo.createdAt, opts.locale)
  if (since) facts.push(opts.sinceTemplate.replace('{date}', since))
  return facts
}

/** One line for the PDFs: "C# 100% · MIT · Since Oct 2024". */
export function repoMetaLine(
  repo: CvOpenSourceRepo,
  opts: { locale: string; otherLabel: string; sinceTemplate: string; maxLanguages?: number },
): string {
  const parts: string[] = []
  const languages = (repo.languages ?? [])
    .slice(0, opts.maxLanguages ?? 1)
    .map((l) => `${l.name === 'Other' ? opts.otherLabel : l.name} ${formatPercent(l.percent)}`)
  parts.push(...languages)
  if (repo.license) parts.push(repo.license)
  const since = formatRepoSince(repo.createdAt, opts.locale)
  if (since) parts.push(opts.sinceTemplate.replace('{date}', since))
  return parts.join(' · ')
}
