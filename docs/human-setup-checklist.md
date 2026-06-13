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

## 2. Database tables (~3 minutes)

1. In the Supabase dashboard, open **SQL Editor**.
2. Open each file in `supabase/migrations/` (in number order: 0001, 0002, 0003…), paste its contents, and click **Run**. Each should report "Success".
3. These create: user profiles (auto-created on signup, holds the user's plan), the waitlist table, the contact-messages table, a tiny keepalive table, and the owner/admin flag - all with Row Level Security enabled.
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

### Path B: Resend (HTTP API, good if your host blocks SMTP)

Some serverless hosts block the ports SMTP needs. Resend sends over plain HTTPS, so it always works, and it has a free tier.

1. Create an account at https://resend.com and add your domain; follow their steps to verify it (a few DNS records).
2. Create an API key in the Resend dashboard.
3. Fill `.env.local`:
   - `EMAIL_PROVIDER=resend`
   - `RESEND_API_KEY=<your key>` (type it yourself; it is a secret)
   - `MAIL_FROM="Your App <hello@yourdomain.com>"` on the domain you verified (required for Resend)
4. For Supabase magic-link emails, Resend also offers SMTP credentials you can paste into Supabase's SMTP settings; or keep Supabase on Path A.

## 5. Google sign-in (optional, ~10 minutes)

Adds a "Continue with Google" button next to the magic link. Credentials go into the SUPABASE DASHBOARD here, not into `.env.local`.

1. Go to https://console.cloud.google.com → create a project (or pick one) → **APIs & Services → OAuth consent screen**. Fill in app name, support email, and your domain. External user type is fine.
2. Open **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**.
3. In the Supabase dashboard, open **Authentication → Sign In / Providers → Google**: it shows you the exact **callback URL** (looks like `https://<project>.supabase.co/auth/v1/callback`). Paste that into the Google form under **Authorized redirect URIs**.
4. Copy the **Client ID** and **Client secret** Google gives you into that same Supabase Google provider screen, and enable the provider.
5. Tell the agent "Google sign-in is configured" - it will flip `auth.googleEnabled` to `true` in `src/config/app.config.ts` and verify the button works with you.

## 6. Payments (when you are ready to charge)

Creating the merchant account is human work: sign up (Polar, Paddle, Lemon Squeezy, Moyasar, Paymob, or Tap), complete business verification/KYC (gateways can take days to approve), and copy the API keys into `.env.local` yourself when the agent asks. The agent follows the strict rules in the `payments-handler` skill: official docs only, sandbox first, and your plan only changes through verified webhooks.

## 7. Analytics (optional, ~5 minutes, free)

Answers "did anyone visit my site?" without cookies or consent banners.

We recommend **Umami** (https://cloud.umami.is): it has a real free tier, no credit card.

1. Create an account at https://cloud.umami.is and click **Add website**; you get a **website ID**.
2. Put it in `.env.local` (and in your host's env vars when you deploy):
   - `NEXT_PUBLIC_UMAMI_WEBSITE_ID=<the id>`
3. Tell the agent "analytics is configured" - it will verify the script loads. Visits appear in the Umami dashboard.

Prefer Plausible (https://plausible.io, paid after a 30 day trial)? Same flow: set `NEXT_PUBLIC_PLAUSIBLE_DOMAIN=yourdomain.com` instead.

---

After steps 1-2: run `pnpm dev`, open http://localhost:3000, click **Sign in**, and use your own email. The magic link should land in your inbox and bring you back signed-in to the dashboard.

When you are ready to go live, follow `docs/deployment.md` (includes the Hostinger managed Node.js guide and its known gotchas).
