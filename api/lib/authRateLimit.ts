import { getHeaderInsensitive } from './httpHeaders'

/**
 * Best-effort, per-instance limiter for failed `/api/auth` attempts.
 *
 * Share ids carry 128 bits of entropy, so guessing one is not realistic; this limiter exists to
 * stop a single client from hammering the endpoint (and Table Storage) with bad ids. State lives in
 * memory, so each Functions instance keeps its own counters and a restart clears them. Only failed
 * attempts are counted: a visitor opening a valid link is never slowed down.
 */

const DEFAULT_MAX_FAILURES = 10
const DEFAULT_WINDOW_SECONDS = 15 * 60
const MAX_TRACKED_CLIENTS = 10_000

type Bucket = { failures: number; windowStartMs: number }

const buckets = new Map<string, Bucket>()

function readIntEnv(name: string, fallback: number, min: number, max: number) {
  const raw = (process.env[name] ?? '').trim()
  if (!raw) return fallback
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback
  return parsed
}

function maxFailures() {
  return readIntEnv('CV_AUTH_MAX_FAILURES', DEFAULT_MAX_FAILURES, 1, 10_000)
}

function windowMs() {
  return readIntEnv('CV_AUTH_FAILURE_WINDOW_SECONDS', DEFAULT_WINDOW_SECONDS, 10, 24 * 60 * 60) * 1000
}

function stripPort(value: string) {
  const trimmed = value.trim()
  // [IPv6]:port
  const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(trimmed)
  if (bracketed) return bracketed[1]
  // IPv4:port (a bare IPv6 address has more than one colon and is left alone)
  if (/^[\d.]+:\d+$/.test(trimmed)) return trimmed.slice(0, trimmed.lastIndexOf(':'))
  return trimmed
}

/** Best guess at the caller's IP from the headers Azure's front ends add. */
export function getClientKey(headers: Record<string, string | undefined> | undefined): string {
  const direct = getHeaderInsensitive(headers, 'x-azure-clientip') ?? getHeaderInsensitive(headers, 'x-client-ip')
  if (direct?.trim()) return stripPort(direct).toLowerCase()
  const forwarded = getHeaderInsensitive(headers, 'x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  if (first) return stripPort(first).toLowerCase()
  return 'unknown'
}

function liveBucket(key: string, nowMs: number): Bucket | undefined {
  const bucket = buckets.get(key)
  if (!bucket) return undefined
  if (nowMs - bucket.windowStartMs >= windowMs()) {
    buckets.delete(key)
    return undefined
  }
  return bucket
}

function prune(nowMs: number) {
  const win = windowMs()
  for (const [key, bucket] of buckets) {
    if (nowMs - bucket.windowStartMs >= win) buckets.delete(key)
  }
  // Still full (many distinct clients in one window): drop the oldest entries.
  while (buckets.size >= MAX_TRACKED_CLIENTS) {
    const oldest = buckets.keys().next().value
    if (oldest === undefined) break
    buckets.delete(oldest)
  }
}

export type RateLimitCheck = { limited: false } | { limited: true; retryAfterSeconds: number }

export function checkAuthRateLimit(key: string, nowMs: number = Date.now()): RateLimitCheck {
  const bucket = liveBucket(key, nowMs)
  if (!bucket || bucket.failures < maxFailures()) return { limited: false }
  const retryAfterMs = bucket.windowStartMs + windowMs() - nowMs
  return { limited: true, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) }
}

export function recordAuthFailure(key: string, nowMs: number = Date.now()): void {
  const bucket = liveBucket(key, nowMs)
  if (bucket) {
    bucket.failures += 1
    return
  }
  if (buckets.size >= MAX_TRACKED_CLIENTS) prune(nowMs)
  buckets.set(key, { failures: 1, windowStartMs: nowMs })
}

/** Test helper. */
export function resetAuthRateLimit(): void {
  buckets.clear()
}
