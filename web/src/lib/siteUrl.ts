/**
 * Absolute URL of a page on this site, e.g. `siteUrl('/')` for a share link. Adds the base path a
 * demo hosted under a sub-path has (vite.config.ts); everywhere else the base is `/`.
 */
export function siteUrl(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${window.location.origin}${base}${path.startsWith('/') ? path : `/${path}`}`
}
