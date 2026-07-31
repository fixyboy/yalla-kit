# Human Setup Checklist

Steps that require a human with a browser - an AI agent cannot do these for you. Do them in order; each step says exactly what to paste back into `.env.local`.

**Privacy rule: keys and passwords go straight from the dashboard into `.env.local`. Never paste them into the AI chat, and the agent will never ask you to.**

## 1. Supabase project (~5 minutes, free)

1. Go to https://supabase.com/dashboard and sign in (GitHub login is fine).
2. Click **New project** → pick any name, a strong database password (save it), and the region closest to your users (e.g. `eu-central` for MENA).
3. When the project finishes provisioning, open **Project Settings → API**.
4. Copy these two values into `.env.local`:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Two more server-only values unlock extra features; add them whenever you need those features:
   - **service_role key** (same API page) → `SUPABASE_SERVICE_ROLE_KEY`. Needed for account deletion in settings and for the admin panel (users list, plan overrides, message read toggles).
   - **Session pooler connection string** (green **Connect** button at the top of the dashboard → Session pooler; fill in your database password) → `DATABASE_URL`. Needed by payment webhooks.
   - Prefer **Neon** (https://neon.tech) for the typed query layer? Paste a Neon connection string as `DATABASE_URL` instead; the kit detects `.neon.tech` and switches drivers automatically. Note: sign-in, profiles, and Row Level Security always stay in Supabase; Neon only replaces where the webhook/admin query layer connects.

## 2. Database tables (~3 minutes)

1. In the Supabase dashboard, open **SQL Editor**.
2. Open each file in `supabase/migrations/` (in number order: 0001, 0002, 0003…), paste its contents, and click **Run**. Each should report "Success".
3. These create profiles, waitlist and contact data, payments, credit history,
   plan presentation, lifetime codes, private uploads, background jobs, and
   admin search support. All are protected by Row Level Security. See
   `docs/parity-features.md` for the migration-to-feature map.
4. **Make yourself the owner** (after your first sign-in): run this one line in the SQL Editor with your own email, and your dashboard will show waitlist signups and contact messages:
   ```sql
   update public.profiles set is_admin = true
   where user_id = (select id from auth.users where email = 'you@example.com');
   ```
4. Heads up: Supabase pauses free projects after 7 days without activity. After you deploy, enable the keep-alive ping (2 minutes, see "Keep your free Supabase project awake" in `docs/deployment.md`) so your app never goes to sleep.

## 3. Auth redirect URLs (~2 minutes)

1. In the Supabase dashboard, open **Authentication → URL Configuration**.
2. Set **Site URL** to your app URL (`http://localhost:3000` during development).
3. Add to **Redirect URLs**: `http://localhost:3000/auth/callback`
4. When you deploy, come back and add the production equivalents.

## 4. Email (later - defaults work for development)

Supabase sends magic-link emails from its own domain by default (rate-limited, fine for development). Your app's own emails (owner notifications, welcomes) need a provider. You have two paths; pick one.

### Path A: SMTP (default, works with most providers)

Easiest if you already have a mailbox. The kit defaults to Hostinger, but the same four `SMTP_*` values work for SES, Postmark, Mailgun, Gmail Workspace, or even Resend's SMTP, just swap host/port/credentials.

#### If you use Hostinger email hosting

1. In hPanel, open **Emails → Email Accounts** and create a mailbox (e.g. `hello@yourdomain.com`). Save the password.
2. Fill `.env.local`:
   - `SMTP_HOST=smtp.hostinger.com`
   - `SMTP_PORT=465`
   - `SMTP_USER=hello@yourdomain.com`
   - `SMTP_PASS=<the mailbox password>`
   - `MAIL_FROM` - leave it out. Emails are automatically sent as
     `"Your App <hello@yourdomain.com>"` (your app name + this mailbox),
     which is the safest setup for deliverability.
3. In hPanel **Emails → DNS settings**, confirm SPF and DKIM records are set for your domain (Hostinger usually adds them automatically) - without them your mail lands in spam.

#### Supabase auth emails from your domain

In the Supabase dashboard, open **Authentication → Emails → SMTP Settings** and enter the SAME credentials. Now magic links also come from your domain.

Then open each Authentication email template and paste the matching HTML from
`supabase/email-templates/`. Preview all Auth and application templates locally
at `/en/dev/emails` and `/ar/dev/emails` before sending them to customers.

### Path B: Resend (HTTP API, good if your host blocks SMTP)

Some serverless hosts block the ports SMTP needs. Resend sends over plain HTTPS, so it always works, and it has a free tier.

1. Create an account at https://resend.com and add your domain; follow their steps to verify it (a few DNS records).
2. Create an API key in the Resend dashboard.
3. Fill `.env.local`:
   - `EMAIL_PROVIDER=resend`
   - `RESEND_API_KEY=<your key>` (type it yourself; it is a secret)
   - `MAIL_FROM="Your App <hello@yourdomain.com>"` on the domain you verified (required for Resend)
4. For Supabase magic-link emails, Resend also offers SMTP credentials you can paste into Supabase's SMTP settings; or keep Supabase on Path A.

## 5. Google and GitHub sign-in (optional, ~10 minutes each)

Adds "Continue with Google/GitHub" buttons next to the magic link. Credentials go into the SUPABASE DASHBOARD here, not into `.env.local`.

### Google

1. Go to https://console.cloud.google.com → create a project (or pick one) → **APIs & Services → OAuth consent screen**. Fill in app name, support email, and your domain. External user type is fine.
2. Open **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**.
3. In the Supabase dashboard, open **Authentication → Sign In / Providers → Google**: it shows you the exact **callback URL** (looks like `https://<project>.supabase.co/auth/v1/callback`). Paste that into the Google form under **Authorized redirect URIs**.
4. Copy the **Client ID** and **Client secret** Google gives you into that same Supabase Google provider screen, and enable the provider.
5. Tell the agent "Google sign-in is configured" - it will flip `auth.googleEnabled` to `true` in `src/config/app.config.ts` and verify the button works with you.

### GitHub

1. Go to https://github.com/settings/developers → **New OAuth App**.
2. In the Supabase dashboard, open **Authentication → Sign In / Providers → GitHub**: copy the **callback URL** it shows into the GitHub form's **Authorization callback URL**. Homepage URL is your app URL.
3. Copy the **Client ID** and a generated **Client secret** from GitHub into that Supabase GitHub provider screen, and enable the provider.
4. Tell the agent "GitHub sign-in is configured" - it will flip `auth.githubEnabled` to `true`.

Password sign-in needs no setup: it works out of the box (`auth.passwordEnabled` in `src/config/app.config.ts`, on by default).

Two-factor authentication (authenticator app) also needs no setup: users turn it on themselves in account settings, and it is asked at every sign-in from then on. If someone loses their authenticator, you reset it for them from the admin panel (see `docs/when-things-break.md` §6).

## 6. Payments with Stripe or Polar (when you are ready to charge)

The kit ships a full adapter for both. **Polar** (https://polar.sh) is the easiest start and works as a merchant of record from any country, including all of MENA; **Stripe** requires a business entity in a supported country. Configure one or both; plans without provider ids simply keep routing to sign-in. Both need `DATABASE_URL` (step 1.5) so webhooks can update plans, and migrations 0006-0007 applied (step 2).

### Polar (~15 minutes)

1. Create an organization at https://sandbox.polar.sh first (test mode; move to https://polar.sh when live).
2. Create your products: one per paid plan PER interval (e.g. "Pro monthly", "Pro yearly"). Copy each **product ID**.
3. Give the product IDs to the agent (they are not secrets) - it fills `providerIds.polar` in `src/config/plans.config.ts`.
4. In **Settings → General → Access Tokens**, create an organization access token → `POLAR_ACCESS_TOKEN` in `.env.local`, plus `POLAR_SERVER=sandbox` while testing.
5. In **Settings → Webhooks**, add endpoint `https://yourdomain.com/api/webhooks/polar` (for local testing Polar can deliver to a tunnel like `ngrok`), select the subscription events, and copy the signing secret → `POLAR_WEBHOOK_SECRET`.

### Stripe (~20 minutes)

1. Create an account at https://dashboard.stripe.com (test mode is fine to start).
2. Create a **Product** per paid plan with a **recurring Price** per interval. Copy each **price ID** (`price_...`).
3. Give the price IDs to the agent - it fills `providerIds.stripe` in `src/config/plans.config.ts`.
4. Create a **restricted API key** (Developers → API keys) → `STRIPE_SECRET_KEY` in `.env.local`.
5. Webhooks: locally, install the Stripe CLI and run `stripe listen --forward-to localhost:3000/api/webhooks/stripe`; it prints the signing secret → `STRIPE_WEBHOOK_SECRET`. In production, add a webhook endpoint for `https://yourdomain.com/api/webhooks/stripe` with the `customer.subscription.*` events and use that endpoint's secret.
6. Enable the **customer portal** once under Settings → Billing → Customer portal (the "Manage subscription" button uses it).

Test the whole loop in sandbox/test mode before going live: checkout a plan with a test card, watch your plan change on the billing page, then cancel from the portal and watch it downgrade.

## 7. Analytics (optional, ~5 minutes, free)

Answers "did anyone visit my site?" without cookies or consent banners.

We recommend **Umami** (https://cloud.umami.is): it has a real free tier, no credit card.

1. Create an account at https://cloud.umami.is and click **Add website**; you get a **website ID**.
2. Put it in `.env.local` (and in your host's env vars when you deploy):
   - `NEXT_PUBLIC_UMAMI_WEBSITE_ID=<the id>`
3. Tell the agent "analytics is configured" - it will verify the script loads. Visits appear in the Umami dashboard.

Prefer Plausible (https://plausible.io, paid after a 30 day trial)? Same flow: set `NEXT_PUBLIC_PLAUSIBLE_DOMAIN=yourdomain.com` instead.

## 8. Rate limiting for production (optional, ~5 minutes, free)

The waitlist and contact forms are rate-limited out of the box. Without setup, the limit lives in one server's memory: fine for a single instance, but it does not hold across serverless instances (Vercel) or restarts. For a shared limit that holds everywhere, add a free Upstash Redis database.

1. Create a free database at https://console.upstash.com (choose Redis).
2. On its page, copy the **REST URL** and **REST token** (REST, not the `redis://` URL).
3. Put them in `.env.local` (and your host's env vars when you deploy):
   - `UPSTASH_REDIS_REST_URL=https://<name>.upstash.io`
   - `UPSTASH_REDIS_REST_TOKEN=...` (type it yourself; it is a secret)

That is all: the limiter switches to Redis automatically when both are set, and falls back to in-memory if Redis is ever unreachable so a hiccup never locks out real users.

## 9. Error monitoring (optional, ~5 minutes, free tier)

So you find out when the app breaks before your users tell you. The kit is server-first: once configured, crashes in API routes, payment webhooks, and server rendering are reported with ZERO extra JavaScript shipped to visitors.

1. Create a project at https://sentry.io (pick "Next.js"); it gives you a **DSN**.
2. Put it in `.env.local` in BOTH forms and set it in your host's env vars too:
   - `SENTRY_DSN=...` (server/edge; secret)
   - `NEXT_PUBLIC_SENTRY_DSN=...` (same value; used only if you enable browser tracking below)
3. Optional, for readable stack traces (uploads source maps at build): also set `SENTRY_ORG`, `SENTRY_PROJECT`, and create an auth token as `SENTRY_AUTH_TOKEN`.
4. Optional, browser error tracking (adds ~40 KB to the client): rename `src/instrumentation-client.ts.example` to `src/instrumentation-client.ts`. Server-side monitoring already covers most real failures, so this is opt-in.

## 10. Scheduled jobs (optional, ~3 minutes; needed for credits and queued work)

A daily job expires old credits (and is the home for any future scheduled work). Setup is one shared secret in three places:

1. Generate a long random string (30+ characters; a password generator is fine).
2. Put it in `.env.local` AND your host's env vars as `CRON_SECRET`.
3. In the GitHub repo: Settings → Secrets and variables → Actions → add a **secret** named `CRON_SECRET` with the same value, and make sure the `APP_URL` **variable** from the keep-alive setup exists.

The daily workflow expires credits. `.github/workflows/background-jobs.yml`
processes the retry queue every ten minutes. Until the values are set, both skip
quietly. The queue also needs `SUPABASE_SERVICE_ROLE_KEY` and migrations 0012,
0015, and 0016.

## 11. Optional Crisp live chat

1. Create a Crisp website and copy its public website id.
2. Set `NEXT_PUBLIC_CRISP_WEBSITE_ID` locally and on the deployment host.
3. Update your cookie and privacy text to name Crisp and describe the data it
   collects in your actual configuration.
4. Verify that Crisp and the WhatsApp button can both be opened.

Unset the variable to load no Crisp script or widget.

## 12. Feature operations

Founder screens for plan presentation, lifetime codes, credit adjustments,
search, deletion, and growth insights need `SUPABASE_SERVICE_ROLE_KEY` plus all
migrations through 0016. Reusable uploads need migration 0012. Full setup and
usage examples are in `docs/parity-features.md`.

## Continuous checks (automatic, no setup)

Every push and pull request runs the full verification harness (lint, typecheck, tests, production build) via `.github/workflows/ci.yml` once the repo is on GitHub. Nothing to configure; it just turns green or red on each change.

---

After steps 1-2: run `pnpm dev`, open http://localhost:3000, click **Sign in**, and use your own email. The magic link should land in your inbox and bring you back signed-in to the dashboard.

When you are ready to go live, follow `docs/deployment.md` (includes the Hostinger managed Node.js guide and its known gotchas).
