<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/social-preview.png">
  <img alt="VaultCV — Your CV. Your keys. A self-hosted CV site where private data never ships in the bundle." src="docs/brand/social-preview-light.png">
</picture>

# VaultCV

A modern React CV SPA where **personal CV data is never bundled into the public site**.

**[Live demo →](https://vaultcv.tiborhorvath.dev/)** Sample data, no sign-up. Unlock the full CV with the access code `demo`, or open the admin from the banner.

**New to this?** VaultCV is a personal CV website you self-host on Azure. Your full CV content stays private on the server. Visitors can see a configurable public subset on the landing page, and use an access code link (or QR code) to unlock the full CV.

- The static site (`web/`) is a "locked by default" shell.
- The private CV JSON is returned by an API (`/api/cv`) **only** when a valid short-lived signed session token is provided.

## Documentation

Suggested order if you are setting up from scratch: [How it works](docs/how-it-works.md) → [Local development](docs/local-development.md) (optional) → [Deployment](docs/deployment-azure.md). Use the index below for everything else.

| Topic | Doc |
|--------|-----|
| How it works | [docs/how-it-works.md](docs/how-it-works.md) |
| Repo structure | [docs/repo-structure.md](docs/repo-structure.md) |
| Security model | [docs/security.md](docs/security.md) |
| Public home page & env vars | [docs/public-home-page.md](docs/public-home-page.md) |
| Localization | [docs/localization.md](docs/localization.md) |
| CV JSON schema | [docs/cv-json-schema.md](docs/cv-json-schema.md) |
| Local development | [docs/local-development.md](docs/local-development.md) |
| Deployment (Azure Static Web Apps) | [docs/deployment-azure.md](docs/deployment-azure.md) |
| Admin mode (Entra roles, profile management) | [docs/admin.md](docs/admin.md) |
| Shareable links, QR, API auth flow | [docs/qr-code-url-format.md](docs/qr-code-url-format.md) |
| Share link management & rotation | [docs/share-links.md](docs/share-links.md) |
| Mock CV for local UI testing | [docs/mock-data.md](docs/mock-data.md) |
| Public demo (static build on its own Static Web App) | [docs/demo.md](docs/demo.md) |
| Syncing with the upstream template | [docs/template-sync.md](docs/template-sync.md) |
| PDF export (react-pdf; Modern layouts and themes, Print-friendly) | [docs/pdf-export.md](docs/pdf-export.md) |
| Brand assets (logo, social preview) | [docs/brand/](docs/brand/README.md) |
| Contributing guide | [CONTRIBUTING.md](CONTRIBUTING.md) |
| License | [LICENSE](LICENSE) |
| Third-party licenses (generated into every build, shown at `/licenses`) | [docs/third-party-licenses.md](docs/third-party-licenses.md) |

## Developer quickstart

Node.js **20.19+** is required locally (Node.js 24 is recommended; CI reads `.nvmrc`, and `api/.nvmrc` pins the API to Node.js 22 to match Azure).

```bash
npm run setup
```

Run from the repo root. It installs `web/` and `api/` dependencies and creates the gitignored local config files (`web/.env.local`, `api/local.settings.json`) from their committed templates, generating a random signing key for you. Safe to re-run.

```bash
npm run dev
```

The site is then at http://localhost:5173 with a fully populated mock CV — no Azure account or secrets needed. Set `VITE_USE_MOCK_CV=0` in `web/.env.local` and run `npm run dev:api` in a second terminal when you want the real API; the dev server proxies `/api` to the Functions host.

```bash
npm test
```

Runs the `web/` and `api/` suites; `npm run lint` lints the frontend. See [docs/local-development.md](docs/local-development.md) for the full list of scripts.

## Customize branding (optional)

The site footer can be customized via public Vite environment variables:

- `VITE_BRAND_NAME`
- `VITE_BRAND_REPO_URL`
- `VITE_BRAND_LINKEDIN_URL`
- `VITE_BRAND_COPYRIGHT_NAME`

For local dev, set these in `web/.env.local` (gitignored). For Azure Static Web Apps, set them as application settings / environment variables for the Static Web App.

The browser tab icon and a footer brandmark (an image or an HTML badge) are set at runtime from the admin branding page — see [docs/admin.md](docs/admin.md#branding).

## Acknowledgments

Parts of this repository and its documentation were created with AI assistance, including AI-assisted editing and AI-generated documentation using [Cursor](https://cursor.com) and [GitHub Copilot](https://github.com/features/copilot).

