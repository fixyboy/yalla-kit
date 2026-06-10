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

## Deploying to Hostinger (managed Node.js)

Battle-tested notes from shipping aiarabicdev.com on Hostinger's managed Node.js
hosting. Two gotchas WILL break your first deploy if you do not know them.

### Gotcha 1: Hostinger never reads pnpm-workspace.yaml

Hostinger's builder installs from `package.json` + `pnpm-lock.yaml` only. Any pnpm
settings that live in `pnpm-workspace.yaml` are invisible during deploys.

That is why this kit declares its build-script policy in `package.json` under the
`pnpm` key:

```json
"pnpm": {
  "ignoredBuiltDependencies": ["@parcel/watcher", "@swc/core", "sharp", "unrs-resolver"]
}
```

Without it, the build fails with `ERR_PNPM_IGNORED_BUILDS` / "Failed to install
dependencies". Skipping these scripts is safe: all four packages ship prebuilt
binaries.

The same list is mirrored in `pnpm-workspace.yaml` for local installs, with a
comment explaining why it exists in both places. If you ever add a package whose
postinstall build you want to skip, add it to BOTH lists.

### Gotcha 2: the 24 hour minimum package release age

Hostinger enforces a minimum release age of 24 hours for npm packages. If any
dependency in your lockfile (typically a fresh Next.js patch) was published less
than 24 hours ago, the build fails with `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`.

A `minimumReleaseAge` override in `pnpm-workspace.yaml` does NOT help on
Hostinger; see gotcha 1, that file is never read. The remedy is one of:

- Pin the previous version of the offending package in `package.json`, update
  `pnpm-lock.yaml` locally (`pnpm install`), commit, and redeploy.
- Or simply wait until the package is 24 hours old and hit **Redeploy**. Nothing
  else needs to change.

### If the domain shows a PHP placeholder after deploy

If your domain serves a PHP/LiteSpeed placeholder page instead of the app, open
hPanel → **Websites** and look for a duplicate entry of the same domain: one PHP,
one Node.js. Delete the PHP one. The Node.js deployment then takes over the
domain.
