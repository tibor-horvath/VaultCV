/**
 * Server-side reader for public GitHub repositories.
 *
 * Only data that changes rarely is kept: description, topics, license, creation date and the
 * language split. Release counts, stars and download totals are deliberately left out, so a CV
 * never shows a number that is already stale when it is read.
 *
 * Visitors never talk to GitHub: the API fetches, caches (see `githubCache.ts`) and serves.
 */

const GITHUB_API = 'https://api.github.com'
/** GitHub rejects requests without a User-Agent. */
const USER_AGENT = 'vaultcv-api'
const DEFAULT_TIMEOUT_MS = 3000
/** Languages shown by name; the rest are summed into one "Other" slice. */
const MAX_NAMED_LANGUAGES = 3

/**
 * GitHub's own login rules: alphanumerics and single inner hyphens, 39 at most. The login is
 * spliced into request paths, so anything else is refused rather than escaped.
 */
const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i
const REPO_NAME = /^[A-Za-z0-9._-]{1,100}$/
const NUGET_PACKAGE_ID = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$/

export function isValidGithubLogin(value: string): boolean {
  return GITHUB_LOGIN.test(value)
}

export function isValidRepoName(value: string): boolean {
  return REPO_NAME.test(value) && value !== '.' && value !== '..'
}

export function isValidNugetPackageId(value: string): boolean {
  return NUGET_PACKAGE_ID.test(value)
}

export type RepoLanguageShare = { name: string; percent: number }

/** One public repository, reduced to what the CV shows. */
export type RepoSnapshot = {
  owner: string
  name: string
  url: string
  description?: string
  topics: string[]
  languages: RepoLanguageShare[]
  license?: string
  /** ISO 8601. */
  createdAt?: string
}

export type PublicRepoListItem = { name: string; description?: string }

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'GitHubError'
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

function githubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    accept: 'application/vnd.github+json',
    'user-agent': USER_AGENT,
    'x-github-api-version': '2022-11-28',
  }
  // Optional: raises the rate limit. Public data only is ever read with it (see `private` checks).
  const token = (process.env.GITHUB_TOKEN ?? '').trim()
  if (token) headers.authorization = `Bearer ${token}`
  return headers
}

async function githubJson<T>(path: string, fetchImpl: FetchLike): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS)
  let response: Response
  try {
    response = await fetchImpl(`${GITHUB_API}${path}`, { headers: githubHeaders(), signal: controller.signal })
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError'
    throw new GitHubError(aborted ? `GitHub timed out for ${path}` : `GitHub request failed for ${path}`, 0)
  } finally {
    clearTimeout(timeout)
  }
  if (!response.ok) throw new GitHubError(`GitHub responded ${response.status} for ${path}`, response.status)
  return (await response.json()) as T
}

type RawRepo = {
  name?: unknown
  owner?: { login?: unknown } | null
  html_url?: unknown
  description?: unknown
  topics?: unknown
  license?: { spdx_id?: unknown } | null
  created_at?: unknown
  private?: unknown
  fork?: unknown
  archived?: unknown
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

/** Byte counts → percentages: the biggest few by name, the remainder as "Other". */
export function summarizeLanguages(bytes: Record<string, unknown>): RepoLanguageShare[] {
  const entries = Object.entries(bytes)
    .filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] > 0)
    .sort((a, b) => b[1] - a[1])
  const total = entries.reduce((sum, [, n]) => sum + n, 0)
  if (!total) return []
  const round = (n: number) => Math.round((n / total) * 1000) / 10
  const named = entries.slice(0, MAX_NAMED_LANGUAGES).map(([name, n]) => ({ name, percent: round(n) }))
  const restBytes = entries.slice(MAX_NAMED_LANGUAGES).reduce((sum, [, n]) => sum + n, 0)
  const rest = round(restBytes)
  return rest >= 0.1 ? [...named, { name: 'Other', percent: rest }] : named
}

/** SPDX `NOASSERTION` means GitHub found a license file it could not identify: show nothing. */
function licenseOf(raw: RawRepo): string | undefined {
  const id = str(raw.license?.spdx_id)
  return id && id !== 'NOASSERTION' ? id : undefined
}

/**
 * Reads one repository. Returns null when it does not exist or is not public, so a repo made
 * private later silently drops off the CV instead of leaking through a token.
 */
export async function fetchRepoSnapshot(owner: string, name: string, fetchImpl: FetchLike = fetch): Promise<RepoSnapshot | null> {
  if (!isValidGithubLogin(owner) || !isValidRepoName(name)) return null
  let raw: RawRepo
  try {
    raw = await githubJson<RawRepo>(`/repos/${owner}/${name}`, fetchImpl)
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) return null
    throw error
  }
  if (raw.private !== false) return null

  const languages = await githubJson<Record<string, unknown>>(`/repos/${owner}/${name}/languages`, fetchImpl)
  const topics = Array.isArray(raw.topics) ? raw.topics.filter((t): t is string => typeof t === 'string' && !!t.trim()) : []

  return {
    owner: str(raw.owner?.login) ?? owner,
    name: str(raw.name) ?? name,
    url: str(raw.html_url) ?? `https://github.com/${owner}/${name}`,
    description: str(raw.description),
    topics,
    languages: summarizeLanguages(languages ?? {}),
    license: licenseOf(raw),
    createdAt: str(raw.created_at),
  }
}

/** The account's own public repositories that are neither forks nor archived, newest activity first. */
export async function listPublicRepos(owner: string, fetchImpl: FetchLike = fetch): Promise<PublicRepoListItem[]> {
  if (!isValidGithubLogin(owner)) throw new GitHubError('Invalid GitHub username.', 400)
  const raw = await githubJson<RawRepo[]>(`/users/${owner}/repos?type=owner&sort=updated&per_page=100`, fetchImpl)
  if (!Array.isArray(raw)) return []
  return raw
    .filter((r) => r.private === false && r.fork !== true && r.archived !== true)
    .flatMap((r) => {
      const name = str(r.name)
      return name ? [{ name, description: str(r.description) }] : []
    })
}
