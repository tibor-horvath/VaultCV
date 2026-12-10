import { getRepoSnapshots, repoCacheKey, type GithubCacheDeps } from './githubCache'
import { isValidGithubLogin, isValidNugetPackageId, isValidRepoName, type RepoLanguageShare } from './githubRepos'

/**
 * The Projects section's "Open source" group.
 *
 * The private profile stores only the owner's choices (`openSource`): the GitHub account, which
 * repositories to show and in what order, an optional NuGet package per repository and an optional
 * description in the profile's language. `/api/cv` replaces that with `openSourceRepos`, built
 * from GitHub's current data, so the CV stays up to date without anyone editing it.
 */

export type OpenSourceRepoConfig = { name: string; nugetPackageId?: string; description?: string }
export type OpenSourceConfig = { githubUser: string; hidden?: boolean; repos: OpenSourceRepoConfig[] }

/** What `/api/cv` serves for one repository. */
export type OpenSourceRepo = {
  owner: string
  name: string
  url: string
  description?: string
  topics: string[]
  languages: RepoLanguageShare[]
  license?: string
  createdAt?: string
  nugetUrl?: string
}

const MAX_REPOS = 20

function obj(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
}

function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Validates the stored choices; anything malformed is dropped rather than failing the CV. */
export function parseOpenSourceConfig(value: unknown): OpenSourceConfig | null {
  const o = obj(value)
  if (!o) return null
  const githubUser = trimmed(o.githubUser)
  if (!isValidGithubLogin(githubUser)) return null
  const seen = new Set<string>()
  const repos: OpenSourceRepoConfig[] = []
  for (const item of Array.isArray(o.repos) ? o.repos : []) {
    const r = obj(item)
    const name = trimmed(r?.name)
    if (!isValidRepoName(name) || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    const nugetPackageId = trimmed(r?.nugetPackageId)
    const description = trimmed(r?.description)
    repos.push({
      name,
      ...(nugetPackageId && isValidNugetPackageId(nugetPackageId) ? { nugetPackageId } : {}),
      ...(description ? { description } : {}),
    })
    if (repos.length >= MAX_REPOS) break
  }
  return { githubUser, hidden: o.hidden === true, repos }
}

export function nugetPackageUrl(packageId: string): string {
  return `https://www.nuget.org/packages/${encodeURIComponent(packageId)}`
}

/**
 * Replaces the stored `openSource` choices on a CV payload with `openSourceRepos`. Never throws:
 * on any failure the CV is served without the group.
 */
export async function resolveOpenSource(data: Record<string, unknown>, deps: GithubCacheDeps): Promise<void> {
  const config = parseOpenSourceConfig(data.openSource)
  delete data.openSource
  delete data.openSourceRepos
  if (!config || config.hidden || !config.repos.length) return

  try {
    const snapshots = await getRepoSnapshots(
      config.githubUser,
      config.repos.map((r) => r.name),
      deps,
    )
    const repos: OpenSourceRepo[] = config.repos.flatMap((choice) => {
      const snapshot = snapshots.get(repoCacheKey(config.githubUser, choice.name))
      if (!snapshot) return []
      return [
        {
          ...snapshot,
          ...(choice.description ? { description: choice.description } : {}),
          ...(choice.nugetPackageId ? { nugetUrl: nugetPackageUrl(choice.nugetPackageId) } : {}),
        },
      ]
    })
    if (repos.length) data.openSourceRepos = repos
  } catch (error) {
    deps.log?.('Could not resolve open source repositories', error)
  }
}
