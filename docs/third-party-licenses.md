# Third-party licenses

VaultCV is MIT-licensed ([LICENSE](../LICENSE)). It also ships other people's code and one font, and their licenses (MIT, ISC, BSD, Apache-2.0, the SIL Open Font License) require the copyright notice and license text to travel with every copy. A deployed site is such a copy, so every build writes those notices into its output.

## What the build writes

| Build | File | Served at |
|---|---|---|
| `npm run build` in `web/` | `web/dist/third-party-notices.txt` | `/third-party-notices.txt` |
| `npm run build:demo` in `web/` | `web/dist-demo/third-party-notices.txt` | `/third-party-notices.txt` on the demo |
| `npm run build` in `api/` | `api/dist/THIRD_PARTY_NOTICES.txt` | not served; deployed with the Functions package |

Visitors read the web notices on the **`/licenses` page**, linked from the site footer ([`LicensesRoute.tsx`](../web/src/routes/LicensesRoute.tsx)). The page fetches `/third-party-notices.txt` at runtime and splits it into entries ([`thirdPartyNotices.ts`](../web/src/lib/thirdPartyNotices.ts)), with search, license filters and the full text of each one, so the text file stays the one source and none of it enters the JS bundle. The dev server has no built file, so a small plugin in [`web/vite.config.ts`](../web/vite.config.ts) generates it with the same script on the first request; restart the dev server after installing packages. The page parses the file's layout (sections between rules of 80 dashes, a `<name> <version>` / `License:` / `Source:` head): change that layout in the script and the parser together.

Each file starts with VaultCV's own license, then the extra assets, then one section per package: name, version, declared license, source URL and the license files the package ships (`LICENSE`, `NOTICE`, `COPYING` and similar).

[`scripts/generate-third-party-notices.mjs`](../scripts/generate-third-party-notices.mjs) writes them from the package's `package-lock.json`: every package that is not a dev dependency, read from `node_modules`. Dev dependencies (Vite, TypeScript, test tools) are not shipped, so they are left out. The script fails the build if a production package from the lockfile is not installed; run `npm ci` in that folder.

## Assets that are not npm packages

The Inter font in `web/src/assets/fonts/` (embedded in PDF exports) is under the SIL Open Font License 1.1, kept next to the font files as [`OFL.txt`](../web/src/assets/fonts/OFL.txt). The web build passes it to the script as an extra entry.

When you add another font, image set or other asset with its own license, put its license file next to it and add a `"<label>=<path>"` argument to the generator in the `postbuild` and `build:demo` scripts of [`web/package.json`](../web/package.json).

## Licenses in use

All production dependencies are under permissive licenses (MIT, ISC, BSD, Apache-2.0, 0BSD, CC0). `dompurify` is dual-licensed MPL-2.0 or Apache-2.0; VaultCV uses it under Apache-2.0. Before adding a dependency, check that its license is not copyleft (GPL, AGPL, LGPL), which would put conditions on how VaultCV itself is distributed.

`simple-icons` is CC0, but the logos it draws are their owners' trademarks: use them only to link to that service, not to suggest endorsement.
