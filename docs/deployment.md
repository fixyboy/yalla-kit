# Deployment

How to take a project built on this kit live. Before deploying anything, run
`/ship-check` and make sure it reports GO.

Whatever the host, three things always need updating for production:

1. `.env.local` values become the host's environment variables, with
   `NEXT_PUBLIC_APP_URL` set to the real domain (no trailing slash).
2. Supabase **Authentication → URL Configuration**: set the Site URL to the real
   domain and add `https://yourdomain.com/auth/callback` to Redirect URLs.
3. If Google sign-in is enabled, add the production domain to the Google OAuth
   client too.

Before the first production deploy, apply every migration through 0016 and
review `docs/parity-features.md`. Set `SUPABASE_SERVICE_ROLE_KEY` for admin,
lifetime, credit, and background-job operations. Set `CRON_SECRET` if either
scheduled workflow is enabled.

## Keep your free Supabase project awake

Supabase pauses free-tier projects after 7 days without API activity. A paused
project means sign-in and every database read fails until someone restores it
from the dashboard. The kit ships a complete workaround:

- `/api/health` performs one real read (the `keepalive` table from migration
  0004) through the anon key and reports `{ ok: true, db: "reachable" }`.
- `.github/workflows/keepalive.yml` pings that endpoint twice a week. To turn
  it on: push the repo to GitHub (Actions is on by default), then open
  **Settings → Secrets and variables → Actions → Variables** and create
  `APP_URL` with your deployed site URL. That variable is the only manual
  step; until it exists the workflow exits quietly.
- Caveat: GitHub pauses scheduled workflows in repos with no commits for 60
  days (it emails you; one click re-enables). Fine for active projects, risky
  for ship-and-forget ones.
- The more set-and-forget option: point any free uptime pinger (UptimeRobot,
  cron-job.org) at `https://yourdomain.com/api/health`. It pings forever with
  no GitHub involvement, plus you get downtime alerts for free.

Container platforms should use `/api/health?shallow=1` for liveness. That mode
checks the Next.js process without marking a healthy container dead during a
temporary Supabase outage.

If the project still gets paused (laptop-only projects with no deploy yet),
restore it in the Supabase dashboard and ping the endpoint manually. Upgrading
to the Pro plan removes pausing entirely.

## Deploying to Hostinger (managed Node.js)

Battle-tested notes from shipping yalla-kit sites on Hostinger's managed Node.js
hosting. Know these before your first deploy.

### Know the build environment: pnpm 11 via corepack

Hostinger's build image runs pnpm through corepack (currently pnpm 11.5.3 on
Node 22). pnpm 11 changed the config language, and that drives everything below:

- pnpm 11 no longer reads the `pnpm` field in `package.json` at all. Settings
  live in `pnpm-workspace.yaml`.
- The build-script settings were renamed: the policy is now `allowBuilds`
  (a map of package name to true/false), and `strictDepBuilds` is ON by default,
  so an unreviewed dependency with install scripts fails the install.
- pnpm environment overrides now use the `pnpm_config_*` prefix, not
  `npm_config_*`.

Do NOT add a `packageManager` field to `package.json` to pin pnpm. Corepack on
Hostinger refuses to switch versions and fails the whole build if the pin
differs from its own.

This kit's `pnpm-workspace.yaml` declares the policy in both dialects
(`allowBuilds` for pnpm 11, the legacy `ignoredBuiltDependencies` for pnpm 10)
plus `minimumReleaseAge: 60`. This exact combination is verified: clean installs
exit 0 on both pnpm 10.33 and pnpm 11.5.3. If you ever skip another package's
install scripts, add it to BOTH lists.

### Error: ERR_PNPM_IGNORED_BUILDS / "Failed to install dependencies"

Means the build-script policy is missing or in the wrong dialect for the pnpm
version doing the install. Fix: declare the policy in `pnpm-workspace.yaml` as
above. Skipping the scripts for `@parcel/watcher`, `@swc/core`, `sharp`, and
`unrs-resolver` is safe: all four ship prebuilt binaries.

### Error: ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION

Hostinger fails builds when a dependency in the lockfile (typically a fresh
Next.js patch) was published less than 24 hours ago. The kit's
`minimumReleaseAge: 60` in `pnpm-workspace.yaml` relaxes this to 60 minutes.
If it still triggers, either pin the previous version of the offending package
(update `pnpm-lock.yaml` locally with `pnpm install`, commit, redeploy) or wait
until the package is old enough and hit **Redeploy**.

### If the domain shows a PHP placeholder after a green deploy

If your domain serves a PHP/LiteSpeed placeholder page instead of the app, the
cause is usually a duplicate website entry for the same domain in hPanel
(one PHP, one Node.js). Open hPanel → **Websites** and delete the PHP one. The
Node.js deployment then takes over the domain.

## Deploying with Docker

The production `Dockerfile` builds Next.js standalone output, runs as an
unprivileged user, exposes port 3000, and includes a shallow health check.

```bash
docker build -t yalla-kit .
docker run --env-file .env.production -p 3000:3000 yalla-kit
```

For local container development:

```bash
docker compose up --build
```

Environment files are excluded from image builds. Supply secrets at runtime
through the host, orchestrator, or `--env-file`; never copy them into the
Dockerfile.

## Running the retry queue

The queue endpoint is `POST /api/cron/jobs` and accepts only
`Authorization: Bearer <CRON_SECRET>`. GitHub Actions calls it every ten
minutes. Any scheduler that can send that header can replace GitHub. Run only
one or many workers: database claims are atomic and concurrent-safe.

Monitor `background_jobs` with the Supabase table editor or a server-only admin
tool. Repeated failures end in `failed` with `last_error`; do not expose this
table through a browser policy because payloads may contain private data.
