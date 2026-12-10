import type { CvOpenSourceConfig } from '../../types/cv'
import type { OpenSourceDraft } from './types'

const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

export function isValidGithubLogin(value: string): boolean {
  return GITHUB_LOGIN.test(value.trim())
}

export function emptyOpenSourceDraft(): OpenSourceDraft {
  return { githubUser: '', hidden: false, repos: [] }
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** The stored `openSource` object → editor state; anything unreadable starts empty. */
export function parseOpenSourceDraft(value: unknown): OpenSourceDraft {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return emptyOpenSourceDraft()
  const o = value as Record<string, unknown>
  const repos = (Array.isArray(o.repos) ? o.repos : []).flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const r = item as Record<string, unknown>
    const name = str(r.name).trim()
    return name ? [{ name, nugetPackageId: str(r.nugetPackageId), description: str(r.description) }] : []
  })
  return { githubUser: str(o.githubUser), hidden: o.hidden === true, repos }
}

/** Editor state → what the private profile stores; undefined when there is nothing to keep. */
export function serializeOpenSource(draft: OpenSourceDraft): CvOpenSourceConfig | undefined {
  const githubUser = draft.githubUser.trim()
  const repos = draft.repos
    .filter((r) => r.name.trim())
    .map((r) => ({
      name: r.name.trim(),
      ...(r.nugetPackageId.trim() ? { nugetPackageId: r.nugetPackageId.trim() } : {}),
      ...(r.description.trim() ? { description: r.description.trim() } : {}),
    }))
  if (!githubUser && !repos.length) return undefined
  return { githubUser, ...(draft.hidden ? { hidden: true } : {}), repos }
}
