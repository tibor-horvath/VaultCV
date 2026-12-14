# Admin pages

VaultCV includes admin-only routes for dashboard, profile editing, share-link management, site branding and PDF settings. Every admin page has the same top bar: a breadcrumb, the page's own actions (for example Save and Discard, with an unsaved-changes note) and an account menu with the other admin pages, the language and light/dark theme, and sign out.

## Access

- Admin dashboard: `/admin`
- Admin editor: `/admin/editor`
- Admin share tools: `/admin/share`
- Branding: `/admin/branding`
- PDF settings and downloads: `/admin/pdf`
- Sign in (Entra ID): `/.auth/login/aad`
- Verify identity: `/.auth/me`
- Sign out: `/.auth/logout`

## Roles

The admin UI and admin APIs are protected using the Static Web Apps `admin` role:

- UI routes: `/admin/*`
- API routes: `/api/manage/*`

Primary admin API endpoints:

- `GET /api/manage/links`
- `POST /api/manage/links`
- `POST /api/manage/links/{id}/revoke`
- `GET /api/manage/profile/private`
- `PUT /api/manage/profile/private`
- `GET /api/manage/profile/public`
- `PUT /api/manage/profile/public`
- `GET /api/manage/profile/image`
- `PUT /api/manage/profile/image`
- `DELETE /api/manage/profile/image`

Public (unauthenticated) image endpoint:

- `GET /api/public-profile/image`

In the Azure Portal, open your Static Web App resource → **Role assignments** and assign yourself the `admin` role.

## Profile slug (important)

The admin editor reads/writes profile JSON blobs using the server-side app setting **`CV_PROFILE_SLUG`** (the same slug used by the public `/api/public-profile` and `/api/cv` endpoints).

If `CV_PROFILE_SLUG` is missing, the admin profile endpoints return an error.

## Localization in admin

- Admin surfaces (`/admin`, `/admin/editor`, `/admin/share`, `/admin/branding`, `/admin/pdf`) use shared i18n catalogs (`en`, `de`, `hu`) for UI labels, actions, confirmations, and status/error messages.
- On `/admin/editor`, the selected editor locale is also the current admin UI language. Switching locale changes both the localized CV payload being edited (`private/public` per locale) and the editor UI copy.
- When the editor opens, it starts in the current UI language if that locale is supported by the app catalogs.
- The editor includes an explicit **Add language** action.
  - Available locales are loaded from `/api/locales` and reflect app UI locale catalogs.
  - When adding a locale, the editor switches to that locale immediately so content can be created, and the editor UI switches with it.
- Locale availability is no longer configured from admin settings; profile editing is constrained to locales supported by app catalogs.

## Reordering in editor

The editor (`/admin/editor`) supports drag-and-drop reordering for both top-level sections and section items.

- Top-level section order is persisted into `sectionOrder` in profile JSON and used by the landing page, `/cv`, and PDF export (same order). Reorderable sections include credentials, skills & languages, experience, projects, education, hobbies & interests, and honors & awards (Basics stays pinned).
- Basics is always pinned at the top and is not reorderable.
- Desktop UX: a fixed left sidebar shows section labels and supports drag-to-reorder plus click-to-scroll.
- Mobile UX: a bottom sheet can be opened from the header action (**Reorder sections**) and supports drag-to-reorder.

Item-level drag-and-drop is available inside sections that use list rows/chips:

- Credentials
- Skills/Languages chips
- Hobbies & interests chips
- Links
- Experience rows and per-experience skills chips
- Projects rows and project tags chips
- Education

## Share links

The share page (`/admin/share`) creates links like:

- `/?s=<SHARE_ID>`

These links are stored in Azure Table Storage and support:

- expiry
- revoke
- optional admin-only metadata (`sharedWith`, `notes`) that is never returned by public endpoints

See [share-links.md](share-links.md) for full details on creating, revoking, rotating share links, and the QR code / share actions available on each link.

## Branding

The branding page (`/admin/branding`) sets two things shown on every page, with a live light/dark preview:

- **Browser tab icon** — the CV owner's initials (default) or an uploaded PNG, SVG, ICO or JPG (up to 64 KB).
- **Footer brandmark** — shown above the footer links. Either an image (PNG, JPG or SVG, up to 256 KB, with an optional dark-theme variant, alt text and link) or an HTML snippet such as a one-paste inline-SVG badge (up to 32 KB, with an optional dark-theme snippet).

Branding is stored as `<slug>-branding.json` in the profile container (images as base64 data URLs, plus the PDF style set on the [PDF page](#pdf)) and served publicly by `GET /api/branding` (cached for 60 seconds). Admins edit it through `GET`/`PUT /api/manage/branding`, which validates file types against their bytes, sizes and link schemes.

HTML snippets are sanitized in the browser with DOMPurify right before display: scripts, event handlers, `<style>`, forms, frames, and `style`/`class` attributes are removed, links always open in a new tab with `rel="noopener noreferrer"`, and SVG `<animate>`/`<set>` may not target `href` or event attributes. The site's CSP still applies, so images from other hosts will not load — inline the SVG instead.

## PDF

The PDF page (`/admin/pdf`) sets the style of the **Modern** PDF that visitors download and lets you download exactly what they get.

- **Modern PDF style** — one control for the **layout** (Sidebar, Banner or Timeline) and the **color theme** (Indigo, Teal, Graphite, Burgundy or Forest), with a short description of each and a live page miniature. Visitors still choose only Modern or Print-friendly; the Print-friendly PDF always stays black ink. See [pdf-export.md](pdf-export.md#modern-layout) for what each layout looks like.
- **Download** — the Modern and Print-friendly PDFs of the CV in a language you pick. The Modern one uses the layout and theme selected above, even before you save, so you can compare them without changing what visitors get.

The style is saved with the site branding (`pdfLayout`, `pdfTheme` in `<slug>-branding.json`, left out when they are the defaults) through `PUT /api/manage/branding`; saving here keeps the favicon and brandmark as they are. Downloads read the private CV through the admin-only `GET /api/manage/cv?locale=<locale>`, which answers `404` when that language has no CV yet.

## Public visibility model

The editor (`/admin/editor`) supports per-field visibility controls for fields that can be shown on the public landing page. Some blocks use a **section-level** public toggle (entire section on or off), including skills, languages, hobbies & interests, and honors & awards—mirroring how you can expose or hide those arrays in the public profile JSON.

Always-private fields are never exposed publicly:

- contact details: `email`, `mobile`
- credential dates: `dateEarned`, `dateExpires`
- education-sensitive metadata (for example GPA/honors/thesis/advisor)
- share-link notes and metadata

The **Profile photo** section lets you:

- Upload and crop a JPEG or PNG image (stored in Blob Storage as `{slug}-profile-image`).
- Toggle whether the photo appears on the public landing page. When the toggle is off the photo is still stored and visible in the editor, but `basics.photoUrl` is omitted from the public profile payload.
- Delete the photo entirely.

## Security notes (important)

### Trust boundary for admin APIs

All admin Functions use `authLevel: anonymous` and rely on Azure Static Web Apps authentication/authorization.

- The Functions enforce the `admin` role based on SWA-provided identity headers.
- The Static Web Apps config must also restrict `/api/manage/*` to the `admin` role to reduce exposure and prevent accidental misconfiguration.

### Direct reachability / header spoofing risk

Do **not** deploy these Functions as a separately reachable public Function App. If a client can reach the Functions host directly and inject SWA identity headers, they could bypass authz.

Use one of these deployment patterns:

- Preferred: SWA managed Functions (SWA front door is the only ingress)
- If using a separate Function App: restrict ingress (private endpoint / IP restrictions / front it with a trusted reverse proxy that strips identity headers and enforces auth)

