# Deployment (Azure Static Web Apps)

> **Cost:** Azure Static Web Apps has a **free tier** that is sufficient for this project. You only need a paid plan if you require custom authentication providers. A free Azure account includes enough credit to get started — sign up at [azure.microsoft.com/free](https://azure.microsoft.com/free).

## Prerequisites

Before deploying, make sure you have:

- **An Azure account** — [Create one free](https://azure.microsoft.com/free) if you don't have one. You'll need a credit card to verify identity, but you won't be charged for the free tier.
- **A GitHub account** — Azure SWA deploys from GitHub automatically via GitHub Actions (a built-in CI/CD pipeline). [Sign up free](https://github.com/join).
- **This repository on GitHub** — Either fork it or push your own copy. If you're new to this, see [GitHub's guide to creating a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template).
- **Azure CLI** *(Option A only)* — Used to run the infrastructure template. [Install guide](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli).
- **Node.js 20.19+** *(local only; Node.js 22 recommended)* — The build runs in GitHub Actions in the cloud (Node.js 22), so you only need local Node if you want to test before pushing.

## Step 1 — Fork or push the repo to GitHub

Azure Static Web Apps deploys directly from a GitHub repository. Every time you push a commit to your main branch, Azure automatically rebuilds and redeploys the site.

If you cloned this repo locally, push it to your own GitHub account before continuing. Azure deploys from the branch you select (often `main`); use that branch for production deploys unless you configure otherwise.

## Step 2 — Create the Static Web App resource

An **Azure Static Web App** is the cloud resource that hosts your website and API together. A **Resource Group** is just a folder in Azure to keep related resources organised.

### Option A — Infrastructure template (recommended)

[`infra/main.bicep`](../infra/main.bicep) creates everything in one command: the Static Web App (Free plan), a storage account with the `profiles` blob container and the `sharelinks` table, and all application settings from Step 4, including the storage connection string and a random session signing key.

1. Sign in and create a resource group:

   ```bash
   az login
   az group create --name cv-rg --location westeurope
   ```

2. Deploy the template. Replace `my-cv` with a name for your site and `john-doe` with your profile slug:

   ```bash
   az deployment group create      --resource-group cv-rg      --template-file infra/main.bicep      --parameters appName=my-cv profileSlug=john-doe
   ```

   When it finishes, the `siteUrl` output is your site's address. Other optional parameters (regions, container and table names, `allowedOrigins`, `sessionTtlSeconds`) are described at the top of the template.

3. Give GitHub Actions the deployment token so it can publish the site. With the [GitHub CLI](https://cli.github.com/), run this from your repository folder:

   ```bash
   az staticwebapp secrets list --name my-cv --resource-group cv-rg --query properties.apiKey -o tsv      | gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN
   ```

   Without the GitHub CLI, print the token with the `az staticwebapp secrets list` part of the command and paste it into your repo under **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, named `AZURE_STATIC_WEB_APPS_API_TOKEN`.

4. Push to `main`, or run the **Deploy to Azure** workflow from the **Actions** tab. [`.github/workflows/deploy-azure.yml`](../.github/workflows/deploy-azure.yml) builds `web/` and `api/` and uploads them. Until the secret exists, the workflow skips instead of failing.

With this option, Step 4 is already done; continue with Step 3 and Step 5.

> **Re-running the template** replaces *all* application settings with the values in the template, so settings you added by hand in the Portal are removed; pass them as parameters instead. It also generates a new session signing key, which signs out anyone currently signed in. To keep the key stable, pass your own with `sessionSigningKey=<secret>`.

### Option B — Azure Portal

1. Go to the [Azure Portal](https://portal.azure.com) and sign in.
2. In the search bar at the top, type **Static Web Apps** and select it.
3. Click **+ Create**.
4. Fill in the form:
   - **Subscription**: select your subscription (usually just one)
   - **Resource Group**: click **Create new** and give it a name like `cv-rg`
   - **Name**: any unique name, e.g. `my-cv` (this becomes part of your URL)
   - **Plan type**: select **Free**
   - **Region**: choose a region near you (e.g. `West Europe`)
5. Under **Deployment details**, choose **GitHub** as the source and click **Sign in with GitHub** to authorize Azure.
6. Select your **Organization**, **Repository**, and **Branch** (e.g. `main`).
7. Under **Build Details**, set:
   - **Build preset**: `Custom`
   - **App location**: `web`
   - **Api location**: `api`
   - **Output location**: `dist`
8. Click **Review + create**, then **Create**.

Azure will add a workflow file at `.github/workflows/azure-static-web-apps-<name>.yml` to your repo. Depending on your repo's branch-protection settings, Azure may either open a pull request or commit the file directly to `main`. Either way, **check the file immediately** and verify the three build settings are correct — Azure often auto-fills wrong defaults:

| Setting | Required value | Why |
|---|---|---|
| `app_location` | `"web"` | React source lives in `web/` |
| `api_location` | `"api"` | Azure Functions source lives in `api/` |
| `output_location` | `"dist"` | Vite outputs to `dist/`, not `build/` |

If any of these are wrong, edit the file (directly or via a follow-up commit/PR) before the next deployment runs. Wrong values cause the GitHub Actions deployment to fail immediately. You can watch the progress under the **Actions** tab in your GitHub repo.

Before your first production deploy, verify `api/.funcignore` exists and excludes `node_modules/`. Azure SWA zips the `api/` folder for deployment; without `.funcignore`, the package can exceed the size limit. In this repository the Functions’ `scriptFile` values point at bundled output under `api/dist/`, so dependencies are already included in the bundle and the `node_modules/` tree is not needed at runtime. If you adapt this setup without bundling, make sure you do not exclude any runtime dependencies your Functions need.

> **Portal-created workflow:** Azure's workflow uses its own secret (`AZURE_STATIC_WEB_APPS_API_TOKEN_<NAME>`), so the repository's `deploy-azure.yml` keeps skipping and the site is not deployed twice. You can delete `deploy-azure.yml` if you want only one deploy workflow.
>
> The Portal does not create storage. Create a storage account with a private blob container (for example `profiles`) and a table named `sharelinks`, then use its connection string in Step 4.

## Step 3 — Upload a profile photo (optional)

Profile photos are uploaded and managed directly through the **admin editor** — no manual blob or SAS configuration is required. Skip this step if you don't want a profile photo.

Once your site is deployed and you have admin access (see Step 5 and the [admin guide](admin.md)):

1. Open your site and sign in as an admin.
2. Go to `/admin/editor`.
3. In the **Basics** section, click **Upload photo** and select a JPEG or PNG image.
4. Use the crop tool to position and zoom the image, then click **Confirm**.
5. Toggle **Profile photo** to control whether the photo appears on the public landing page.
6. Click **Save** to persist the changes.

The photo is stored in the same Azure Blob Storage container as your profile JSON (configured in Step 4 via `CV_PROFILE_CONTAINER`). No separate storage account or SAS token setup is needed.

## Step 4 — Configure Application settings

> Skip this step if you used the infrastructure template (Option A); it already set these values.

Application settings are the secure, server-side environment variables Azure injects into your API at runtime. **These never appear in your code or git history.**

In the Azure Portal, open your Static Web App → **Settings** → **Environment variables**, and add:

| Setting | Value |
|---|---|
| `CV_SESSION_SIGNING_KEY` | Required signing secret for short-lived session tokens. Use a strong random value.
| `CV_SESSION_TTL_SECONDS` | Optional session token lifetime in seconds. Default: `3600` (1 hour). Allowed range: `60` to `86400`. |
| `CV_AUTH_MAX_FAILURES` | Optional. Failed `/api/auth` attempts allowed per client IP within the window before it answers `429`. Default: `10`. Allowed range: `1` to `10000`. See [security.md](security.md#brute-force-protection). |
| `CV_AUTH_FAILURE_WINDOW_SECONDS` | Optional. Length of that window in seconds. Default: `900` (15 minutes). Allowed range: `10` to `86400`. |
| `CV_PROFILE_SLUG` | Required slug used in blob filenames (for example `john-doe`). This is the **primary** identifier for your profile across the public site and the admin editor. |
| `CV_PROFILE_STORAGE_CONNECTION_STRING` | Required Azure Storage connection string (or use `AZURE_STORAGE_CONNECTION_STRING`). |
| `CV_PROFILE_CONTAINER` | Required container name that holds your profile JSON blobs. |
| `CV_ALLOWED_ORIGINS` | Optional comma-separated origin allowlist for admin mutations (used by CSRF guard). Recommended when you have multiple domains (e.g. apex + `www`). |
| `AZURE_STORAGE_CONNECTION_STRING` | Required for share links (Table Storage). Connection string to the storage account where the `sharelinks` table lives. |
| `CV_SHARELINKS_TABLE` | Optional Table Storage table name for share links. Default: `sharelinks`. |
| `GITHUB_CACHE_TTL_MINUTES` | Optional. How long the Projects › Open source data read from GitHub is reused before a refresh. Default: `60`. The cache lives in `{CV_PROFILE_SLUG}-github-cache.json` in the profile container. |
| `GITHUB_TOKEN` | Optional. A GitHub token that raises the API rate limit. Only public repository data is ever shown; a fine-grained token with no extra permissions is enough. |

> Profile JSON is stored in Blob Storage using these filenames:
>
> - `{CV_PROFILE_SLUG}-private-profile-{locale}.json`
> - `{CV_PROFILE_SLUG}-public-profile-{locale}.json`
>
> The admin editor endpoints (`/api/manage/profile/*`) also use `CV_PROFILE_SLUG`.
>
> You can set values via Azure CLI:
> ```bash
> az staticwebapp appsettings set \
>   --name <your-app-name> \
>   --resource-group <your-rg> \
>   --setting-names CV_SESSION_SIGNING_KEY="<secret>" CV_PROFILE_SLUG="john-doe" CV_PROFILE_CONTAINER="profiles"
> ```

### Blob security and operations guidance

- Minimum: private container + read-only SAS (`sp=r`) with explicit expiry and a rotation schedule.
- Preferred where supported: managed identity-based blob read access, so long-lived SAS secrets are avoided.
- Keep real secrets (`CV_SESSION_SIGNING_KEY`) in app settings/Key Vault, not in blob JSON.

## Step 5 — Verify the deployment

1. In the Azure Portal, open your Static Web App and copy the **URL** from the overview page (e.g. `https://nice-river-abc123.azurestaticapps.net`).
2. Open the URL in your browser — you should see the landing page with your name and title.
3. Create a share link from the admin page (`/admin/share`) and open it to confirm the full CV unlocks correctly. Optionally append `&lang=<locale>` to the share link to confirm the forced language.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| SWA deployment fails with package/upload size limit error (around 250 MB) | `api/node_modules` was included in the API deployment artifact | Add `api/.funcignore` and exclude at least `node_modules/` plus source-only files (for example `**/*.ts`). This project runs bundled API handlers from `api/dist/*/index.js`, so TypeScript source and dev dependencies are not required at runtime. |
| GitHub Actions workflow fails on first deploy after SWA creation | `api_location` or `output_location` wrong in the auto-generated workflow file | Open `.github/workflows/azure-static-web-apps-<name>.yml` and set `api_location: "api"` and `output_location: "dist"` (Azure often defaults `api_location` to `""` and `output_location` to `"build"`). |
| GitHub Actions workflow fails | Build error in the code | Check the **Actions** tab in your GitHub repo for the error message. |
| API returns 401 for every request | Expired or revoked share link | Create a fresh share link from the admin page. Increase `CV_SESSION_TTL_SECONDS` if your intended session window is longer. |
| API returns 401 and debug shows `signature_mismatch` while headers are present | Wrong token source selected (often a platform-injected `Authorization` bearer token) | Prefer the `cv_session` cookie over `Authorization` in API token resolution. |
| API returns "Server is not configured." | Missing required auth config | Ensure `CV_SESSION_SIGNING_KEY` is set in Azure app settings. |
| Landing page shows no profile details | Missing public profile blob | Ensure `CV_PROFILE_SLUG`, `CV_PROFILE_STORAGE_CONNECTION_STRING` (or `AZURE_STORAGE_CONNECTION_STRING`), and `CV_PROFILE_CONTAINER` are set, and the `{slug}-public-profile-{locale}.json` blob exists. |
| Profile photo not loading | No image uploaded yet | Upload a photo via the admin editor: `/admin/editor` → Basics → **Upload photo**. |
| Site shows "page not found" for routes | Routing config missing | Ensure `staticwebapp.config.json` was deployed — it should be in the `web/public/` folder. |
