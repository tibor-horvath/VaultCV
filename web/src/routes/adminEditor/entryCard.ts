/** Counts how many visibility flags are switched on. */
export function countPublicFlags(flags: Record<string, boolean> | undefined) {
  const values = Object.values(flags ?? {})
  return { publicCount: values.filter(Boolean).length, total: values.length }
}

/** Shared classes so every collapsible entry card looks and behaves the same. */
export const entryDetailsClass =
  'group/entry min-w-0 flex-1 rounded-card border border-line bg-surface open:border-accent/40 open:shadow-card'
export const entrySummaryClass = 'vc-focusable cursor-pointer list-none rounded-card px-4 py-2 [&::-webkit-details-marker]:hidden'
export const entryBodyClass = 'space-y-2 border-t border-line px-4 pb-4 pt-4'

/** Joins a start and end into "start – end", dropping whichever is blank. */
export function formatDateRange(start?: string, end?: string) {
  const s = (start ?? '').trim()
  const e = (end ?? '').trim()
  if (s && e) return `${s} – ${e}`
  return s || e
}
