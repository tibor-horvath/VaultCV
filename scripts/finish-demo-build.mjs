// Finishes `npm run build:demo` (docs/demo.md) in web/dist-demo:
//
// - staticwebapp.config.json for Azure Static Web Apps, generated from the production config at the
//   repo root. It keeps the SPA fallback and the security headers but drops the role rules: on the
//   demo, /admin/* must open without an Entra sign-in, and there is no API to protect. The
//   production config that Vite copied from web/public is overwritten.
// - 404.html, a copy of index.html, for hosts without SPA rewrites (GitHub Pages).
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'web', 'dist-demo')

const prod = JSON.parse(await fs.readFile(path.join(root, 'staticwebapp.config.json'), 'utf8'))
const demo = {
  navigationFallback: prod.navigationFallback,
  globalHeaders: prod.globalHeaders,
}
await fs.writeFile(path.join(out, 'staticwebapp.config.json'), JSON.stringify(demo, null, 2) + '\n', 'utf8')
await fs.copyFile(path.join(out, 'index.html'), path.join(out, '404.html'))
console.log('Demo build finished: wrote staticwebapp.config.json (no role rules) and 404.html.')
