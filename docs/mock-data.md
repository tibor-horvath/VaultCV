# Mock data for local UI testing (no API required)

If you want to see a fully populated CV UI locally without setting up Azure Functions, use the web mock mode. This is the easiest way to preview your CV design quickly.

Running `npm run setup` from the repo root already enables it. To do it by hand:

- Copy `web/.env.local.example` to `web/.env.local`
- Set `VITE_USE_MOCK_CV=1` (only one value — do not duplicate the variable)
- Run `npm run dev` from the repo root (or in `web/`)

If you also want example public/branding values in local development, copy `web/.env.example` instead and keep `VITE_USE_MOCK_CV=1`.

While mock mode is on, the dev server's `/api` proxy is disabled — the UI never calls the backend, so there is nothing to forward. Set `VITE_USE_MOCK_CV=0` to switch to the real API.

The mock data is defined in the web source and is only active when `VITE_USE_MOCK_CV=1` is set — it is never used in production. `npm run build` checks this: it fails if mock code reaches the bundle. The same mock data also powers the [public demo](demo.md), a separate static build.

## Public page and access codes

The landing page shows a mock public profile (the mock CV without contact details, projects, credentials or awards), so the page and its access card render without the API. Any access code unlocks the mock CV, and a few words in the code pick a state to look at:

| Code contains | Result |
|---------------|--------|
| `invalid` | Refused: back on the landing page with "That code didn't work" |
| `expired` | A session that has already ended: back on the landing page with "Your access has expired" |
| `soon` | A 30-minute session, to see the countdown close to its end |
| anything else | A 2-hour session |

## Admin pages

The admin pages work in mock mode too, signed in as a pretend admin (`admin@example.com`) with no Entra setup. Saves to the CV, branding, PDF style, hidden locales and share links are kept in memory until the page reloads. Admin › Share CV starts with three sample links: one active (`demo`), one revoked and one expired.

In dev mock mode, any access code still unlocks the CV (see the table above). The [demo build](demo.md) is stricter: only an active share link works, and saves last until the tab closes.

## Seeing loading states

The mock responds instantly, so loading states (the CV skeleton, the admin session spinner) are gone before you can look at them. Add an artificial delay to `web/.env.local`:

```
VITE_MOCK_LATENCY_MS=1500
```

Every mock API call then waits that many milliseconds, which holds the loading screens on-screen. Remove it (or set `0`) to go back to instant responses. This affects mock mode only.
