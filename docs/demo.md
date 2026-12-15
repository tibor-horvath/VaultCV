# Public demo

The demo is a static build of the web app that runs entirely in the visitor's browser: the [mock CV](mock-data.md) plus a pretend signed-in admin, with no API, no Azure resources and no secrets. Visitors can try the locked landing page, unlock the full CV with an access code, download the PDFs, and use every admin page.

**Live demo:** [vaultcv.tiborhorvath.dev](https://vaultcv.tiborhorvath.dev/), deployed from `main` as described below. Its admin is at [/admin](https://vaultcv.tiborhorvath.dev/admin).

## What visitors can do

- **Public page:** the sample CV's public part, with a **Demo** banner at the top that gives the access code.
- **Unlock the CV:** enter the access code `demo`, or open `/?s=demo`. As on a real site, only an active share link opens the CV: a wrong, revoked or expired code is refused.
- **Admin:** "Try the admin" in the banner opens the dashboard, with no sign-in. Edit the CV, create and revoke share links, change the branding and the PDF theme and layout. Changes show up on the public pages too: a new headline appears on the landing page, and a share link created in Admin › Share CV unlocks the CV.
- **Reset demo:** in the banner. It drops every change and starts over.

### Where changes are kept

Changes are saved in the tab's `sessionStorage`. They survive reloads and navigation in that tab, and are gone when the tab closes. Each tab is its own sandbox: nothing is sent to a server, and nobody else ever sees what a visitor typed. The demo has no shared state, so it needs no scheduled reset.

Profile photo upload is not available in the demo.

## Build it

From the repo root:

```bash
npm run build:demo
```

The output goes to `web/dist-demo/` (gitignored), separate from the production `web/dist/`. The build finishes by writing a demo `staticwebapp.config.json` (see below) and a `404.html` copy of `index.html`, so hosts without SPA rewrites still serve deep links such as `/admin/share`.

To host it under a sub-path (for example a GitHub Pages project site), set `VITE_DEMO_BASE` when building, for example `VITE_DEMO_BASE=/VaultCV/`. Routing, assets and share links all follow it. (In Git Bash on Windows, also set `MSYS_NO_PATHCONV=1`, or the shell rewrites the path.)

To look at it locally:

```bash
cd web
npx vite preview --mode demo --outDir dist-demo
```

## Deploy it to Azure Static Web Apps

The demo gets its own Static Web App, on the Free plan, apart from your real CV site. [`infra/demo.bicep`](../infra/demo.bicep) creates it: just the app, with no storage, secrets or application settings.

1. Create a resource group and the app (a separate group from the real site keeps them apart):

   ```bash
   az group create --name vaultcv-demo-rg --location westeurope
   az deployment group create \
     --resource-group vaultcv-demo-rg \
     --template-file infra/demo.bicep \
     --parameters appName=vaultcv-demo
   ```

   The `siteUrl` output is the demo's address.

2. Store the app's deployment token as the repository secret `AZURE_STATIC_WEB_APPS_DEMO_TOKEN`:

   ```bash
   az staticwebapp secrets list --name vaultcv-demo --resource-group vaultcv-demo-rg --query properties.apiKey -o tsv \
     | gh secret set AZURE_STATIC_WEB_APPS_DEMO_TOKEN
   ```

   This is a different secret from the real site's `AZURE_STATIC_WEB_APPS_API_TOKEN`, so the two deployments can never be mixed up.

3. Push to `main`, or run **Actions › Deploy demo › Run workflow**. [`.github/workflows/deploy-demo.yml`](../.github/workflows/deploy-demo.yml) builds the demo and uploads `web/dist-demo`, with no API. Until the secret exists, the workflow skips.

**Custom domain:** in the Portal, open the demo app's **Custom domains** and add, for example, `demo.example.com` (a CNAME to the app's default hostname). Free-plan apps get a managed certificate. Keep the demo on its own address, apart from your real CV site, so nobody mistakes the sample for the real thing.

### Why the demo has its own SWA config

The production `staticwebapp.config.json` requires the `admin` role for `/admin/*`. On the demo, that would send visitors to an Entra sign-in instead of the admin pages. The demo build therefore ends with [`scripts/finish-demo-build.mjs`](../scripts/finish-demo-build.mjs), which writes a demo config to `web/dist-demo`. It is generated from the production config at the repo root, keeping the SPA fallback and the security headers (CSP included) but dropping the role rules and the API runtime.

### Other hosts

`web/dist-demo` is plain static files, so any static host works. The build also writes `404.html` for hosts without SPA rewrites, such as GitHub Pages. To serve it under a sub-path, build with `VITE_DEMO_BASE` (see above).

## How it stays out of production

Demo mode and mock mode are compile-time flags (`__DEMO_MODE__`, `__MOCK_MODE__`), set in [`web/vite.config.ts`](../web/vite.config.ts):

| Flag | On when |
|------|---------|
| `__DEMO_MODE__` | `vite build --mode demo` (`npm run build:demo`) |
| `__MOCK_MODE__` | the demo build, or the dev server with `VITE_USE_MOCK_CV=1` |

Demo mode depends only on the build mode, never on an environment variable, so an app setting on a real deployment cannot turn a production site into a demo. In a normal build both flags are `false`, and the bundler drops every mock module: the sample CV, the pretend admin and the demo banner.

`npm run build` checks this every time. Its `postbuild` step ([`scripts/check-no-mock-in-bundle.mjs`](../scripts/check-no-mock-in-bundle.mjs)) fails the build if strings that only mock code contains turn up in `web/dist`.

The pretend admin affects only what the page shows. On a real site, admin data is protected by Static Web Apps roles on the server (`/api/manage/*` requires the `admin` role), and the demo build has no API to protect.

## Where the code is

| File | Role |
|------|------|
| `web/src/lib/mockStore.ts` | The pretend backend's data: profiles, hidden locales, branding, share links. Seeded from the mock CV; stored in `sessionStorage` in the demo. |
| `web/src/lib/mockAdminFetch.ts` | Answers `/.auth/me`, `/api/locales` and `/api/manage/*` from the store. |
| `web/src/lib/mockApiClient.ts` | `/api/auth` and `/api/cv`. In the demo, it checks codes against the share links and serves the saved CV. |
| `web/src/components/DemoBanner.tsx` | The banner: access code, admin link, reset. |
