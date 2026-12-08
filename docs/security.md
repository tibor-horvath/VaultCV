# Security model (important)

This is **real server-side enforcement**: without a valid signed session token, the CV API returns 401 (access denied) and the website cannot load your CV data at all.

Session details:

- Session cookie name: `cv_session`
- Cookie flags: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`
- Expiry: controlled by `CV_SESSION_TTL_SECONDS` (default `3600`)
- **Cookie only**: `/api/auth` returns the session token solely in the `HttpOnly` cookie. The JSON body carries only the expiry time, so script running in the page (including injected script) cannot read or exfiltrate the token.
- UX behavior: when the session expires, the app returns to the landing page (same origin, root URL)
- **Revocation**: session tokens are cryptographically bound to their originating share link ID. When you revoke a share link from the admin panel, all existing sessions using that link are immediately invalidated on the next API request, even if the token has not expired.

## Share link revocation & immediate session invalidation

When a share link is revoked via the admin panel:

1. The share link record is marked as revoked in Azure Table Storage
2. On the **next API request** from any holder of that share's session token, the server re-validates the share link status
3. If the link is no longer valid (revoked, expired, or deleted), the API returns 401 and the session ends
4. The user must re-authenticate with a new or different share link

This ensures that revoking a share link is effective and cannot be bypassed by holding a still-valid session token. The validation is synchronous and happens on every protected endpoint (`/api/cv`, `/api/private-profile/image`, etc.).

## Brute-force protection

Share ids are 128-bit random values, so guessing one is not realistic. `/api/auth` still limits **failed** attempts per client IP (missing, malformed, unknown, revoked or expired share ids), so a single client cannot hammer the endpoint or Table Storage:

- After `CV_AUTH_MAX_FAILURES` failures (default `10`) within `CV_AUTH_FAILURE_WINDOW_SECONDS` (default `900`, i.e. 15 minutes), further attempts from that IP get `429 Too Many Requests` with a `Retry-After` header until the window ends.
- Successful unlocks are never counted, so visitors with a valid link are not slowed down.
- The client IP is read from `X-Azure-ClientIP`, then `X-Client-IP`, then the first `X-Forwarded-For` entry.
- Counters live in memory on each Functions instance. This is best-effort: they reset when an instance restarts and are not shared across scaled-out instances. For a hard guarantee, put a WAF rate-limit rule (e.g. Azure Front Door) in front of the app.

## Share link view tracking

Each successful unlock bumps the link's `viewCount` and `lastViewedAtEpoch`. The update is conditional on the row's ETag and retried on conflict, so simultaneous opens are not lost. If recording the view fails, the error is logged and the visitor is still let in.

## Public vs private configuration

- **Public (`VITE_*`)**: embedded into the built web bundle. Only use for non-sensitive values like display name, title, and branding links.
- **Private (server-side app settings)**: never commit. This includes `CV_SESSION_SIGNING_KEY` and any deployment tokens.

Local-only files that should remain uncommitted:

- `web/.env.local`
- `api/local.settings.json`

