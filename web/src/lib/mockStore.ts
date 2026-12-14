import type { Locale } from './i18n'
import { getMockCv, getMockPublicProfile } from './mockCv'
import { readCachedBranding, writeCachedBranding, type SiteBranding } from './siteBranding'

/**
 * What the pretend backend holds in mock mode and in the demo build: the admin's saved profiles,
 * hidden locales, branding and share links. The admin pages write it through `mockAdminFetch`,
 * and the public pages read it back, so an edit in the demo admin shows up on the demo site.
 *
 * Dev mock mode keeps it in memory until the page reloads. The demo build also keeps it in
 * `sessionStorage`: it survives reloads and new pages in the same tab, and is gone when the tab
 * closes. Nothing ever leaves the visitor's browser.
 */

export const MOCK_LOCALES = ['en', 'de', 'hu']

/** The access code the demo advertises (README, demo banner). Seeded as an active share link. */
export const DEMO_ACCESS_CODE = 'demo'

export type MockShareLink = {
  rowKey: string
  notes?: string
  createdAtEpoch: number
  expiresAtEpoch: number
  revokedAtEpoch?: number
  lastViewedAtEpoch?: number
  viewCount?: number
}

type ProfileKind = 'private' | 'public'

type MockState = {
  /** `${kind}:${locale}` → the JSON text the editor saved. Missing keys are seeded on first read. */
  profiles: Record<string, string>
  disabledLocales: string[]
  branding: SiteBranding | null
  links: MockShareLink[]
}

const STORAGE_KEY = 'vaultcv-demo-state'
const DAY = 24 * 60 * 60

function nowEpoch() {
  return Math.floor(Date.now() / 1000)
}

function seedLinks(): MockShareLink[] {
  const now = nowEpoch()
  return [
    {
      rowKey: DEMO_ACCESS_CODE,
      notes: 'Public demo code',
      createdAtEpoch: now - 3 * DAY,
      expiresAtEpoch: now + 365 * DAY,
      lastViewedAtEpoch: now - 2 * 60 * 60,
      viewCount: 12,
    },
    {
      rowKey: 'k3v9-recruiter-q3',
      notes: 'Recruiter at a fictional agency',
      createdAtEpoch: now - 40 * DAY,
      expiresAtEpoch: now + 20 * DAY,
      revokedAtEpoch: now - 5 * DAY,
      viewCount: 3,
    },
    {
      rowKey: 'p7x2-meetup-2025',
      notes: 'Meetup QR code',
      createdAtEpoch: now - 90 * DAY,
      expiresAtEpoch: now - 60 * DAY,
      lastViewedAtEpoch: now - 75 * DAY,
      viewCount: 27,
    },
  ]
}

function emptyState(): MockState {
  return { profiles: {}, disabledLocales: [], branding: null, links: seedLinks() }
}

function loadState(): MockState {
  if (!__DEMO_MODE__) return emptyState()
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) return { ...emptyState(), ...(JSON.parse(raw) as Partial<MockState>) }
  } catch {
    // Unreadable or blocked storage: start fresh.
  }
  // A fresh demo tab starts from the default look, not what an earlier tab left in the
  // long-lived branding cache.
  writeCachedBranding({})
  return emptyState()
}

let state: MockState | null = null

function current(): MockState {
  state ??= loadState()
  return state
}

function persist() {
  if (!__DEMO_MODE__ || !state) return
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage full or blocked: the demo still works until the page reloads.
  }
}

/** Forgets every demo change: saved profiles, branding, links. The caller reloads the page. */
export function resetMockState() {
  state = null
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
  writeCachedBranding({})
}

function profileKey(kind: ProfileKind, locale: string) {
  return `${kind}:${locale}`
}

function seedProfile(kind: ProfileKind, locale: string): string {
  if (!MOCK_LOCALES.includes(locale)) return ''
  // The demo publishes only part of the CV, so its landing page shows the difference an access
  // code makes. Dev mock mode starts with every field public, so every editor toggle is filled in.
  const cv = kind === 'public' && __DEMO_MODE__ ? getMockPublicProfile(locale as Locale) : getMockCv(locale as Locale)
  return JSON.stringify(cv, null, 2)
}

export function readMockProfile(kind: ProfileKind, locale: string): string {
  const s = current()
  const key = profileKey(kind, locale)
  if (!(key in s.profiles)) s.profiles[key] = seedProfile(kind, locale)
  return s.profiles[key] ?? ''
}

export function writeMockProfile(kind: ProfileKind, locale: string, json: string) {
  current().profiles[profileKey(kind, locale)] = json
  persist()
}

export function getMockDisabledLocales(): string[] {
  return [...current().disabledLocales]
}

export function setMockLocaleDisabled(locale: string, disabled: boolean) {
  const s = current()
  s.disabledLocales = s.disabledLocales.filter((l) => l !== locale)
  if (disabled) s.disabledLocales.push(locale)
  persist()
}

export function getMockBranding(): SiteBranding {
  const s = current()
  // Dev mock mode seeds from the browser's branding cache, which a save also writes, so it
  // survives reloads there too.
  s.branding ??= readCachedBranding()
  return s.branding
}

export function setMockBranding(branding: SiteBranding) {
  current().branding = branding
  persist()
}

export function listMockLinks(): MockShareLink[] {
  return [...current().links].sort((a, b) => b.createdAtEpoch - a.createdAtEpoch)
}

export function createMockLink(notes: string | undefined, expiresInDays: number): string {
  const days = Number.isFinite(expiresInDays) && expiresInDays > 0 ? Math.min(Math.floor(expiresInDays), 3650) : 30
  const id = Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36)).join('')
  const now = nowEpoch()
  current().links.push({ rowKey: id, notes: notes?.trim() || undefined, createdAtEpoch: now, expiresAtEpoch: now + days * DAY })
  persist()
  return id
}

export function revokeMockLink(id: string): boolean {
  const link = current().links.find((l) => l.rowKey === id)
  if (!link) return false
  link.revokedAtEpoch ??= nowEpoch()
  persist()
  return true
}

/** The demo's `/api/auth`: an active share link opens the CV, and counts as a view. */
export function redeemMockLink(code: string): boolean {
  const id = code.trim()
  const link = current().links.find((l) => l.rowKey === id)
  const now = nowEpoch()
  if (!link || link.revokedAtEpoch || link.expiresAtEpoch <= now) return false
  link.viewCount = (link.viewCount ?? 0) + 1
  link.lastViewedAtEpoch = now
  persist()
  return true
}
