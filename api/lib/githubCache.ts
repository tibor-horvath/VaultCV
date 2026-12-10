import { readGithubCacheJson, writeGithubCacheJson } from './profileBlobStore'
import { fetchRepoSnapshot, type RepoSnapshot } from './githubRepos'

/**
 * Keeps GitHub repository data for an hour (GITHUB_CACHE_TTL_MINUTES), so one fetch serves every
 * CV view in that window. The blob is shared by all function instances; a per-instance copy in
 * memory saves the storage round trip on a warm instance.
 *
 * Failure never empties the section: when GitHub cannot be reached, the last good copy is served,
 * however old.
 */

const DEFAULT_TTL_MINUTES = 60

/**
 * Bump whenever `RepoSnapshot` gains or changes a field. The blob outlives deploys; entries of
 * another version are treated as expired.
 */
export const CACHE_SCHEMA_VERSION = 1

type CacheEntry = { cachedAt: number; snapshot: RepoSnapshot | null }
type CacheDoc = { schemaVersion: number; entries: Record<string, CacheEntry> }

export type GithubCacheDeps = {
  slugFromName: string
  now?: () => number
  fetchSnapshot?: (owner: string, name: string) => Promise<RepoSnapshot | null>
  readCache?: (slugFromName: string) => Promise<string>
  writeCache?: (slugFromName: string, jsonText: string) => Promise<void>
  log?: (...args: unknown[]) => void
}

let memoryDoc: { slug: string; doc: CacheDoc } | null = null
const inFlight = new Map<string, Promise<RepoSnapshot | null>>()

export function cacheTtlMs(): number {
  const configured = Number(process.env.GITHUB_CACHE_TTL_MINUTES)
  const minutes = Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_TTL_MINUTES
  return minutes * 60 * 1000
}

export function repoCacheKey(owner: string, name: string): string {
  return `${owner}/${name}`.toLowerCase()
}

function emptyDoc(): CacheDoc {
  return { schemaVersion: CACHE_SCHEMA_VERSION, entries: {} }
}

function parseDoc(text: string): CacheDoc {
  try {
    const parsed = JSON.parse(text) as Partial<CacheDoc>
    if (parsed?.schemaVersion !== CACHE_SCHEMA_VERSION || !parsed.entries || typeof parsed.entries !== 'object') return emptyDoc()
    return { schemaVersion: CACHE_SCHEMA_VERSION, entries: parsed.entries as Record<string, CacheEntry> }
  } catch {
    return emptyDoc()
  }
}

async function loadDoc(deps: Required<Pick<GithubCacheDeps, 'slugFromName' | 'readCache' | 'log'>>): Promise<CacheDoc> {
  if (memoryDoc?.slug === deps.slugFromName) return memoryDoc.doc
  let doc = emptyDoc()
  try {
    const text = await deps.readCache(deps.slugFromName)
    if (text.trim()) doc = parseDoc(text)
  } catch (error) {
    deps.log('Could not read the GitHub cache blob', error)
  }
  memoryDoc = { slug: deps.slugFromName, doc }
  return doc
}

/** Collapses the refreshes that concurrent misses for one repo would otherwise each start. */
function fetchOnce(key: string, run: () => Promise<RepoSnapshot | null>): Promise<RepoSnapshot | null> {
  const pending = inFlight.get(key)
  if (pending) return pending
  const promise = run().finally(() => inFlight.delete(key))
  inFlight.set(key, promise)
  return promise
}

/**
 * Snapshots for the given repositories of one owner, keyed by `repoCacheKey`. A repo that does not
 * exist or is not public maps to null; one that has never been fetched successfully and cannot be
 * fetched now is absent.
 */
export async function getRepoSnapshots(owner: string, names: string[], deps: GithubCacheDeps): Promise<Map<string, RepoSnapshot | null>> {
  const now = deps.now ?? Date.now
  const log = deps.log ?? (() => undefined)
  const fetchSnapshot = deps.fetchSnapshot ?? ((o: string, n: string) => fetchRepoSnapshot(o, n))
  const readCache = deps.readCache ?? ((slug: string) => readGithubCacheJson({ slugFromName: slug }))
  const writeCache =
    deps.writeCache ?? (async (slug: string, jsonText: string) => void (await writeGithubCacheJson({ slugFromName: slug, jsonText })))

  const doc = await loadDoc({ slugFromName: deps.slugFromName, readCache, log })
  const ttl = cacheTtlMs()
  const result = new Map<string, RepoSnapshot | null>()
  let changed = false

  await Promise.all(
    names.map(async (name) => {
      const key = repoCacheKey(owner, name)
      const cached = doc.entries[key]
      if (cached && now() - cached.cachedAt < ttl) {
        result.set(key, cached.snapshot)
        return
      }
      try {
        const snapshot = await fetchOnce(key, () => fetchSnapshot(owner, name))
        doc.entries[key] = { cachedAt: now(), snapshot }
        result.set(key, snapshot)
        changed = true
      } catch (error) {
        log('GitHub refresh failed; serving the cached copy if any', { repo: key, error })
        if (cached) result.set(key, cached.snapshot)
      }
    }),
  )

  if (changed) {
    try {
      await writeCache(deps.slugFromName, JSON.stringify(doc))
    } catch (error) {
      log('Could not write the GitHub cache blob', error)
    }
  }
  return result
}

/** Test hook: forget the per-instance copy. */
export function clearGithubMemoryCache() {
  memoryDoc = null
  inFlight.clear()
}
