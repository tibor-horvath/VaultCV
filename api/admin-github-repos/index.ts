import { GitHubError, isValidGithubLogin, listPublicRepos } from '../lib/githubRepos'
import { requireAdmin } from '../lib/swaAuth'

/**
 * Admin-only: the account's public, non-fork, non-archived repositories, for the editor's
 * Open source checklist. Read-only and never cached: the admin wants to see a new repo at once.
 */

type Context = {
  log?: (...args: unknown[]) => void
  res?: { status: number; headers?: Record<string, string>; body?: unknown }
}

type HttpRequest = {
  method?: string
  headers?: Record<string, string | undefined>
  query?: Record<string, string | undefined>
}

function jsonResponse(status: number, body: unknown) {
  return {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    body,
  }
}

export default async function (context: Context, req: HttpRequest) {
  const auth = requireAdmin(req.headers)
  if (!auth.ok) {
    context.res = jsonResponse(auth.status, { error: 'Unauthorized' })
    return
  }
  if ((req.method ?? 'GET').toUpperCase() !== 'GET') {
    context.res = jsonResponse(405, { error: 'Method not allowed' })
    return
  }

  const user = (req.query?.user ?? '').trim()
  if (!isValidGithubLogin(user)) {
    context.res = jsonResponse(400, { error: 'Invalid GitHub username.' })
    return
  }

  try {
    const repos = await listPublicRepos(user)
    context.res = jsonResponse(200, { repos })
  } catch (error) {
    if (error instanceof GitHubError && error.status === 404) {
      context.res = jsonResponse(404, { error: 'GitHub user not found.' })
      return
    }
    context.log?.('Listing GitHub repositories failed', error)
    context.res = jsonResponse(502, { error: 'GitHub could not be reached.' })
  }
}
