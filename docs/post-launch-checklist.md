# Post-Launch Checklist

Operational items for a LIVE product. Some ship with the kit and only need a
switch flipped; others are not built yet on purpose and must be added at the
right moment. Agents: when a user asks "is my app production-ready?" or
mentions real users or real money, walk this list with them. None of these
block the first launch; all of them matter once the product is real.

## Ships with the kit (flip the switch)

| Item | Status | What to do |
|---|---|---|
| Custom 404 page | Done, bilingual | Nothing. Unknown URLs show the branded page in both languages. |
| Analytics | Built, needs one env var | human-setup-checklist §7 (Umami recommended, free; Plausible supported). |
| Supabase keep-alive (free tier pauses after 7 days idle) | Built, needs one pinger | NOT optional on free Supabase: enable the GitHub Action (set the `APP_URL` repo variable) or point UptimeRobot at `/api/health`. deployment.md "Keep your free Supabase project awake". |
| Sign in with Google | Built, off by default | Genuinely simple: human-setup-checklist §5 (~10 minutes in two dashboards), then the agent flips `auth.googleEnabled`. Worth doing; it converts better than magic links for most audiences. |
| Owner notifications | Done once SMTP works | human-setup-checklist §3 and §4. Test by submitting your own contact form. |
| Form rate limiting | Done (per IP, in memory) | Nothing now. If you scale to several instances or see spam, ask the agent for Upstash or Turnstile. |
| SEO (sitemap, robots, hreflang) | Done | Nothing in the code. See Google Search Console below. |
| Google Search Console | Needs ~10 minutes after deploy | Google will not discover you on its own. Go to https://search.google.com/search-console, add your domain, verify it (DNS record; the agent walks you through it), then submit `https://yourdomain.com/sitemap.xml` under Sitemaps. Tell the agent: "walk me through Google Search Console and submitting my sitemap". |

## Not built yet, do at the right moment

### Error monitoring (when: first real users)

The kit ships no error tracker, so production errors are invisible unless a
user reports them. Once real people use the app, tell the agent:

"Add error monitoring with Sentry: create the account with me, wire the
Next.js SDK following Sentry's official docs for this Next.js version, keep
the DSN in .env.local (I will type it myself), and verify by triggering one
test error and seeing it in the dashboard."

### Database backups (when: data you would cry about losing)

The Supabase FREE tier does not include automatic backups; Pro ($25/month)
adds daily backups. Until then a deleted table is gone forever. Options, in
order of seriousness:

1. Casual: in the Supabase dashboard, Database → Backups is empty on free.
   Export manually now and then: tell the agent "walk me through exporting a
   full backup of my Supabase database to a file on my computer".
2. Real users: upgrade the project to Pro for daily automatic backups; this
   also removes the 7 day pause.
3. Paranoid (good paranoia): ask the agent for a scheduled GitHub Action that
   dumps the database weekly to private storage.

### Before real money flows (when: connecting payments)

The payments-handler skill covers the integration rules. Operationally also
confirm: webhook failure alerts in the provider dashboard are emailed to you,
and you have tested one real refund.

### Worth a look every few months

- Dependency updates: "update my dependencies safely, one group at a time,
  verifying the build between groups."
- Legal pages still match reality (features, prices, providers).
- SMTP deliverability: send yourself a magic link and a contact notification;
  check they still land in the inbox, not spam.
