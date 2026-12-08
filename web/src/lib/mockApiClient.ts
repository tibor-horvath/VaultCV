import type { LocalizedCvData } from '../types/localization'
import { getMockCv } from './mockCv'
import type { ApiClient, ApiResult } from './apiTypes'

type MockSession = { expiresAtMs: number }

/**
 * Dev-only: the mock resolves instantly, so loading states (spinner, CV skeleton) flash past
 * before they can be looked at. Set `VITE_MOCK_LATENCY_MS=1500` in `web/.env.local` to hold them
 * on screen. Unset or `0` keeps the mock instant, which is what the tests rely on.
 */
const mockLatencyMs = Number((import.meta.env.VITE_MOCK_LATENCY_MS as string | undefined) ?? 0)

function simulateLatency(): Promise<void> {
  if (!Number.isFinite(mockLatencyMs) || mockLatencyMs <= 0) return Promise.resolve()
  return new Promise((resolve) => setTimeout(resolve, mockLatencyMs))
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
    // A code containing "invalid" is refused, so the landing page's "code not valid" state can be seen.
    if (code.trim().toLowerCase().includes('invalid')) return { ok: false, status: 401, code: 'unauthorized' }
    const session = this.createSession(code || 'mock')
    return { ok: true, data: { expiresAt: new Date(session.expiresAtMs).toISOString() } }
  }

  async fetchCv(locale: string): Promise<ApiResult<LocalizedCvData>> {
    await simulateLatency()
    const exp = this.getExpiresAtIso()
    if (!exp) return { ok: false, status: 401, code: 'unauthorized' }
    return { ok: true, data: getMockCv(locale), sessionExpiresAt: exp }
  }
}

