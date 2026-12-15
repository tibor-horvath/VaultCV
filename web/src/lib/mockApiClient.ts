import type { LocalizedCvData } from '../types/localization'
import { getMockCv } from './mockCv'
import { readMockProfile, redeemMockLink } from './mockStore'
import type { ApiClient, ApiResult } from './apiTypes'

type MockSession = { expiresAtMs: number }

/**
 * Dev-only: the mock resolves instantly, so loading states (spinner, CV skeleton) flash past
 * before they can be looked at. Set `VITE_MOCK_LATENCY_MS=1500` in `web/.env.local` to hold them
 * on screen. Unset or `0` keeps the mock instant, which is what the tests rely on. The demo build
 * ignores it, so a local `.env.local` cannot slow the demo down.
 */
const mockLatencyMs = __DEMO_MODE__ ? 0 : Number((import.meta.env.VITE_MOCK_LATENCY_MS as string | undefined) ?? 0)

function simulateLatency(): Promise<void> {
  if (!Number.isFinite(mockLatencyMs) || mockLatencyMs <= 0) return Promise.resolve()
  return new Promise((resolve) => setTimeout(resolve, mockLatencyMs))
}

/** The demo's `/api/cv`: the private CV as the demo admin last saved it. */
function demoCv(locale: string): LocalizedCvData {
  const mock = getMockCv(locale)
  try {
    const saved = readMockProfile('private', locale)
    // Repo choices are not resolved here; the mock CV's repos stand in for GitHub data.
    if (saved.trim()) return { ...(JSON.parse(saved) as LocalizedCvData), openSourceRepos: mock.openSourceRepos }
  } catch {
    // An unparsable save falls back to the sample CV.
  }
  return mock
}

export class MockApiClient implements ApiClient {
  // Mirrors the real cookie: one session per browser, which page code never holds directly.
  private session: MockSession | null = null

  private createSession(code: string) {
    const normalized = code.trim().toLowerCase()
    const now = Date.now()
    const ttlMs =
      normalized.includes('expired') ? -60_000 : normalized.includes('soon') ? 30 * 60_000 : 2 * 60 * 60_000
    this.session = { expiresAtMs: now + ttlMs }
    return this.session
  }

  private getExpiresAtIso(): string | undefined {
    const session = this.session
    if (!session) return undefined
    if (session.expiresAtMs <= Date.now()) return undefined
    return new Date(session.expiresAtMs).toISOString()
  }

  async exchangeAccessCode(code: string): Promise<ApiResult<{ expiresAt?: string }>> {
    await simulateLatency()
    // The demo checks codes like the real API: only an active share link from Admin › Share opens the CV.
    if (__DEMO_MODE__ && !redeemMockLink(code)) return { ok: false, status: 401, code: 'unauthorized' }
    // A code containing "invalid" is refused, so the landing page's "code not valid" state can be seen.
    if (code.trim().toLowerCase().includes('invalid')) return { ok: false, status: 401, code: 'unauthorized' }
    const session = this.createSession(code || 'mock')
    return { ok: true, data: { expiresAt: new Date(session.expiresAtMs).toISOString() } }
  }

  async fetchCv(locale: string): Promise<ApiResult<LocalizedCvData>> {
    await simulateLatency()
    const exp = this.getExpiresAtIso()
    if (!exp) return { ok: false, status: 401, code: 'unauthorized' }
    return { ok: true, data: __DEMO_MODE__ ? demoCv(locale) : getMockCv(locale), sessionExpiresAt: exp }
  }
}

