# Repo structure

- `web/`: React + TypeScript SPA (Vite) — the website visitors see
- `api/`: Azure Functions (TypeScript) — the server-side API that guards your CV data. Deployment packaging is controlled by `api/.funcignore`; because this repo bundles runtime dependencies into `api/dist/*/index.js`, build artifacts (including `node_modules/`) are excluded from SWA uploads.
- `infra/`: Bicep templates. `main.bicep` provisions the Static Web App, storage and app settings (see [Deployment](deployment-azure.md)); `demo.bicep` provisions the separate public demo app (see [Demo](demo.md))
- `scripts/`: build helpers (for example `sync-swa-config.mjs`, `check-no-mock-in-bundle.mjs`, which fails `npm run build` if mock code reaches the production bundle, `finish-demo-build.mjs`, which writes the demo's own SWA config, and `generate-third-party-notices.mjs`, which writes the dependency license notices into each build; see [third-party-licenses.md](third-party-licenses.md))
- `staticwebapp.config.json`: routing and security headers config

`staticwebapp.config.json` at the repo root is the canonical config. The `web` package `prebuild` script runs `scripts/sync-swa-config.mjs`, so `npm run build` in `web/` copies it to `web/staticwebapp.config.json` and `web/public/staticwebapp.config.json` and avoids config drift.
