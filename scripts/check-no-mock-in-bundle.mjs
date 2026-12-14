// Fails the production build if any mock or demo code reached the bundle.
//
// Mock mode and the demo build (docs/demo.md) ship a pretend signed-in admin and a sample CV. Both
// are switched on by compile-time flags (web/vite.config.ts), so a normal build drops them; this
// check makes sure it stays that way. Runs after `npm run build` in web/ (its `postbuild` script).
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'web', 'dist')

// Strings only mock code contains: the fake principal, the demo's storage key, a sample CV project.
const markers = ['mock-admin', 'admin@example.com', 'vaultcv-demo-state', 'Private CV SPA']

async function* walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) yield* walk(full)
    else if (/\.(js|html)$/.test(entry.name)) yield full
  }
}

const hits = []
for await (const file of walk(dist)) {
  const text = await fs.readFile(file, 'utf8')
  for (const marker of markers) if (text.includes(marker)) hits.push(`${path.relative(root, file)}: "${marker}"`)
}

if (hits.length) {
  console.error('Mock or demo code is in the production bundle:\n  ' + hits.join('\n  '))
  console.error('Mock code must only run behind __MOCK_MODE__ / __DEMO_MODE__ (web/vite.config.ts).')
  process.exit(1)
}
console.log('Production bundle contains no mock or demo code.')
