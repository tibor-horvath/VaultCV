// Writes the third-party license notices that must travel with every built copy of VaultCV.
//
// MIT, BSD, Apache-2.0 and the SIL Open Font License all require their copyright notice and license
// text to ship with redistributed copies. The build output is what gets deployed (and later sold as
// a ready-made instance), so the notices are generated into it on every build:
//
//   node scripts/generate-third-party-notices.mjs <package-dir> <output-file> [<label>=<license-file> ...]
//
// <package-dir> is web or api. Its package-lock.json decides which packages ship: every installed
// package that is not a dev dependency. Their license files are read from node_modules, so run this
// after `npm install`. Extra <label>=<file> pairs add assets that are not npm packages (the Inter font).
// VaultCV's own LICENSE always comes first.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const [pkgArg, outArg, ...extraArgs] = process.argv.slice(2)
if (!pkgArg || !outArg) {
  console.error('Usage: generate-third-party-notices.mjs <package-dir> <output-file> [<label>=<license-file> ...]')
  process.exit(2)
}
const pkgDir = path.resolve(pkgArg)
const outFile = path.resolve(outArg)

const LICENSE_FILE = /^(licen[cs]e|copying|notice)([.-].*)?$/i
const RULE = '-'.repeat(80)

async function readJson(file) {
  return JSON.parse(await fs.readFile(file, 'utf8'))
}

async function licenseTexts(dir) {
  let names
  try {
    names = await fs.readdir(dir)
  } catch {
    return null
  }
  const files = names.filter((name) => LICENSE_FILE.test(name)).sort()
  const texts = []
  for (const name of files) {
    const stat = await fs.stat(path.join(dir, name))
    if (stat.isFile()) texts.push((await fs.readFile(path.join(dir, name), 'utf8')).replace(/\r\n/g, '\n').trim())
  }
  return texts
}

function licenseName(license) {
  if (!license) return 'UNKNOWN'
  if (typeof license === 'string') return license
  return license.type ?? 'UNKNOWN'
}

const lock = await readJson(path.join(pkgDir, 'package-lock.json'))
const seen = new Map()
const missing = []

for (const [location, entry] of Object.entries(lock.packages ?? {})) {
  // '' is the package itself; links point at workspace folders, not published packages.
  if (!location || entry.link || entry.dev || entry.devOptional) continue
  const dir = path.join(pkgDir, location)
  let manifest
  try {
    manifest = await readJson(path.join(dir, 'package.json'))
  } catch {
    // An optional dependency for another platform is in the lockfile but not installed.
    if (entry.optional) continue
    missing.push(location)
    continue
  }
  const key = `${manifest.name}@${manifest.version}`
  if (seen.has(key)) continue
  seen.set(key, {
    name: manifest.name,
    version: manifest.version,
    license: licenseName(manifest.license ?? entry.license),
    homepage: manifest.homepage ?? (typeof manifest.repository === 'string' ? manifest.repository : manifest.repository?.url),
    texts: await licenseTexts(dir),
  })
}

if (missing.length) {
  console.error(`Production dependencies are not installed in ${pkgArg}/node_modules (run npm install):\n  ${missing.join('\n  ')}`)
  process.exit(1)
}

const sections = []

const own = (await fs.readFile(path.join(root, 'LICENSE'), 'utf8')).replace(/\r\n/g, '\n').trim()
sections.push(`VaultCV\n\n${own}`)

for (const extra of extraArgs) {
  const at = extra.indexOf('=')
  if (at < 1) {
    console.error(`Expected <label>=<license-file>, got "${extra}"`)
    process.exit(2)
  }
  const label = extra.slice(0, at)
  const text = (await fs.readFile(path.resolve(extra.slice(at + 1)), 'utf8')).replace(/\r\n/g, '\n').trim()
  sections.push(`${label}\n\n${text}`)
}

const packages = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version))
for (const pkg of packages) {
  const head = [`${pkg.name} ${pkg.version}`, `License: ${pkg.license}`]
  if (pkg.homepage) head.push(`Source: ${pkg.homepage.replace(/^git\+/, '')}`)
  const body = pkg.texts?.length
    ? pkg.texts.join(`\n\n`)
    : `The package ships no license file. Its package.json declares the license above; see the source for the full text.`
  sections.push(`${head.join('\n')}\n\n${body}`)
}

const intro = [
  'THIRD-PARTY NOTICES',
  '',
  'This copy of VaultCV includes the third-party software listed below. Each component is',
  'distributed under its own license, reproduced here as the license requires.',
  `Generated from ${path.relative(root, pkgDir) || '.'}/package-lock.json by scripts/generate-third-party-notices.mjs.`,
].join('\n')

await fs.mkdir(path.dirname(outFile), { recursive: true })
await fs.writeFile(outFile, [intro, ...sections].join(`\n\n${RULE}\n\n`) + '\n', 'utf8')
console.log(`Wrote ${path.relative(root, outFile)}: VaultCV, ${extraArgs.length} other asset(s), ${packages.length} package(s).`)
