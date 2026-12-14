import type { Locale } from './i18n'
import { getMockCv, MOCK_OPEN_SOURCE_REPOS } from './mockCv'
import {
  MOCK_LOCALES,
  createMockLink,
  getMockBranding,
  getMockDisabledLocales,
  listMockLinks,
  readMockProfile,
  revokeMockLink,
  setMockBranding,
  setMockLocaleDisabled,
  writeMockProfile,
} from './mockStore'
import { parseSiteBranding } from './siteBranding'

/**
 * Mock mode and the demo build: there is no API or SWA auth behind the page, so the admin pages
 * would bounce to login. This patches `window.fetch` to answer `/.auth/me` with an admin principal
 * and serve `/api/locales` + `/api/manage/*` from `mockStore`, seeded with the mock CV. Every other
 * request goes to the real fetch.
 */

const mockPrincipal = {
  identityProvider: 'mock',
  userId: 'mock-admin',
  userDetails: 'admin@example.com',
  userRoles: ['anonymous', 'authenticated', 'admin'],
  claims: [{ typ: 'email', val: 'admin@example.com' }],
}

type ProfileKind = 'private' | 'public'

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

async function readJsonBody<T>(init: RequestInit | undefined): Promise<T | null> {
  try {
    return typeof init?.body === 'string' ? (JSON.parse(init.body) as T) : null
  } catch {
    return null
  }
}

async function handle(url: URL, method: string, init: RequestInit | undefined): Promise<Response | null> {
  const path = url.pathname

  if (path === '/.auth/me') return json(200, { clientPrincipal: mockPrincipal })

  if (path === '/api/locales' && method === 'GET') {
    // Locales the admin hid are off the public site, as the real API leaves them out.
    const hidden = url.searchParams.get('scope') === 'public' ? getMockDisabledLocales() : []
    return json(200, { locales: MOCK_LOCALES.filter((l) => !hidden.includes(l)) })
  }

  const profileMatch = /^\/api\/manage\/profile\/(private|public)$/.exec(path)
  if (profileMatch) {
    const kind = profileMatch[1] as ProfileKind
    const locale = (url.searchParams.get('locale') ?? 'en').trim().toLowerCase() || 'en'
    if (method === 'GET') return json(200, { json: readMockProfile(kind, locale) })
    if (method === 'PUT') {
      const body = await readJsonBody<{ json?: unknown }>(init)
      if (typeof body?.json !== 'string') return json(400, { error: 'Missing json' })
      writeMockProfile(kind, locale, body.json)
      return json(200, { ok: true })
    }
    if (method === 'DELETE') {
      writeMockProfile(kind, locale, '')
      return json(200, { ok: true })
    }
  }

  // The CV as visitors get it, for the admin PDF page.
  if (path === '/api/manage/cv' && method === 'GET') {
    const locale = (url.searchParams.get('locale') ?? 'en').trim().toLowerCase() || 'en'
    const saved = readMockProfile('private', locale)
    if (!saved.trim()) return json(404, { error: 'No CV for this locale yet.' })
    // Repo choices are not resolved here; the mock CV's resolved repos stand in for GitHub data.
    return json(200, { ...JSON.parse(saved), openSourceRepos: getMockCv(locale as Locale).openSourceRepos })
  }

  if (path === '/api/manage/locale-visibility') {
    if (method === 'GET') return json(200, { disabledLocales: getMockDisabledLocales() })
    if (method === 'PUT') {
      const body = await readJsonBody<{ locale?: unknown; disabled?: unknown }>(init)
      if (typeof body?.locale !== 'string') return json(400, { error: 'Missing locale' })
      setMockLocaleDisabled(body.locale, body.disabled === true)
      return json(200, { ok: true })
    }
  }

  if (path === '/api/branding' || path === '/api/manage/branding') {
    if (method === 'GET') return json(200, getMockBranding())
    if (method === 'PUT' && path === '/api/manage/branding') {
      const body = await readJsonBody<unknown>(init)
      if (body === null) return json(400, { error: 'Invalid JSON' })
      const branding = parseSiteBranding(body)
      setMockBranding(branding)
      return json(200, branding)
    }
  }

  if (path === '/api/manage/github-repos' && method === 'GET') {
    return json(200, {
      repos: [
        ...MOCK_OPEN_SOURCE_REPOS.map((r) => ({ name: r.name, description: r.description })),
        { name: 'dotfiles', description: 'Personal shell and editor configuration.' },
      ],
    })
  }

  if (path === '/api/manage/links') {
    if (method === 'GET') return json(200, { links: listMockLinks() })
    if (method === 'POST') {
      const body = await readJsonBody<{ notes?: unknown; expiresInDays?: unknown }>(init)
      const notes = typeof body?.notes === 'string' ? body.notes : undefined
      return json(200, { id: createMockLink(notes, Number(body?.expiresInDays)) })
    }
  }

  const revokeMatch = /^\/api\/manage\/links\/([^/]+)\/revoke$/.exec(path)
  if (revokeMatch && method === 'POST') {
    return revokeMockLink(decodeURIComponent(revokeMatch[1])) ? json(200, { ok: true }) : json(404, { error: 'Link not found' })
  }

  // No mock profile photo; the editor treats 404 as "no image yet".
  if (path === '/api/manage/profile/image') {
    if (method === 'GET' || method === 'HEAD') return new Response(null, { status: 404 })
    return json(501, { error: 'Profile image upload is not available in the demo' })
  }

  return null
}

let installed = false

export function installMockAdminFetch() {
  if (installed || typeof window === 'undefined') return
  installed = true
  const realFetch = window.fetch.bind(window)

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : null
    const url = new URL(request ? request.url : String(input), window.location.origin)
    if (url.origin === window.location.origin) {
      const method = (init?.method ?? request?.method ?? 'GET').toUpperCase()
      const mocked = await handle(url, method, init)
      if (mocked) return mocked
    }
    return realFetch(input, init)
  }
}
