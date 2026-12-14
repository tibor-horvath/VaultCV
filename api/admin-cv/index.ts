import { getHeaderInsensitive, firstLanguageTagFromAcceptLanguage } from '../lib/httpHeaders'
import { normalizeLocale, readSupportedLocalesCached } from '../lib/localeRegistry'
import { resolveOpenSource } from '../lib/openSource'
import { readProfileJsonV2 } from '../lib/profileBlobStore'
import { requireAdmin } from '../lib/swaAuth'

type Context = {
  log?: (...args: unknown[]) => void
  res?: {
    status: number
    headers?: Record<string, string>
    body?: unknown
  }
}

type HttpRequest = {
  method?: string
  headers?: Record<string, string | undefined>
  query?: Record<string, string | undefined>
}

/** Where an admin (signed in, no share token) can load the profile photo. */
const ADMIN_PHOTO_URL = '/api/manage/profile/image'
const TOKEN_PHOTO_URLS = new Set(['/api/private-profile/image', '/api/public-profile/image'])

function jsonResponse(status: number, body: unknown) {
  return {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    body,
  }
}

/**
 * Admin only: the private CV in one locale exactly as `/api/cv` serves it to a share-link visitor
 * (open source choices resolved to GitHub data), so the admin can download the same PDFs visitors
 * get. The photo points at the admin image endpoint, which needs no share token.
 */
export default async function (context: Context, req: HttpRequest) {
  try {
    const auth = requireAdmin(req.headers)
    if (!auth.ok) {
      context.res = jsonResponse(auth.status, { error: 'Unauthorized' })
      return
    }
    if ((req.method ?? '').toUpperCase() !== 'GET') {
      context.res = jsonResponse(405, { error: 'Method not allowed' })
      return
    }

    const slug = (process.env.CV_PROFILE_SLUG ?? '').trim()
    if (!slug) {
      context.res = jsonResponse(500, { error: 'CV_PROFILE_SLUG is not configured.' })
      return
    }

    const supported = await readSupportedLocalesCached(slug)
    const locale = normalizeLocale(req.query?.locale ?? firstLanguageTagFromAcceptLanguage(getHeaderInsensitive(req.headers, 'accept-language')))
    if (!supported.includes(locale)) {
      context.res = jsonResponse(400, { error: 'Unsupported locale.' })
      return
    }

    const raw = await readProfileJsonV2({ kind: 'private', locale, slugFromName: slug, legacyFallback: false })
    if (!raw.trim()) {
      context.res = jsonResponse(404, { error: 'No CV for this locale yet.' })
      return
    }

    const data = JSON.parse(raw) as Record<string, unknown>
    if (!data.locale) data.locale = locale
    const basics = data.basics as Record<string, unknown> | undefined
    if (basics && typeof basics.photoUrl === 'string' && TOKEN_PHOTO_URLS.has(basics.photoUrl)) {
      basics.photoUrl = ADMIN_PHOTO_URL
    }
    await resolveOpenSource(data, { slugFromName: slug, log: (...args: unknown[]) => context.log?.(...args) })

    context.res = jsonResponse(200, data)
  } catch (e: unknown) {
    context.res = jsonResponse(500, { error: e instanceof Error && e.message ? e.message : 'Internal server error.' })
  }
}
