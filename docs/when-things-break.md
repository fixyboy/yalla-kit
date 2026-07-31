# When Things Break - a guide for the founder

You do not need to debug anything yourself. Your job is to describe the problem
to your AI agent precisely; this page gives you the exact sentence to paste for
the most common failures. Each fix starts by opening your project in
Claude Code and pasting the line shown.

## 1. "My site worked last week, now sign-in and everything else fails"

Most likely cause: your free Supabase project was paused after 7 days without
activity (it happens to everyone once).

Quick check you can do yourself: go to https://supabase.com/dashboard - if the
project says "Paused", click **Restore**. Wait a few minutes and try again.

Paste to the AI:
"My Supabase project was paused and I restored it. Please verify the app works
end to end again, and set up the keep-alive ping from docs/deployment.md so
this never happens again."

## 2. "I deployed but the domain shows a strange placeholder page"

Most likely cause: a duplicate website entry in Hostinger hPanel (one PHP, one
Node.js) and the PHP one is winning.

Paste to the AI:
"My domain shows a PHP or LiteSpeed placeholder instead of my app. Walk me
through the duplicate-website fix in docs/deployment.md, step by step."

## 3. "The site works but emails never arrive (or land in spam)"

Most likely cause: SMTP not configured in BOTH places (your `.env.local` AND
Supabase's Authentication settings), or missing SPF/DKIM records on the domain.

Paste to the AI:
"Magic-link or notification emails are not arriving. Check my SMTP setup
against docs/human-setup-checklist.md sections 3 and 4, tell me which step is
incomplete, and walk me through fixing it. Do not ask me to paste any
passwords in the chat."

## 4. "The build or deploy fails and I do not understand the error"

Paste to the AI, together with a copy of the error text:
"My deploy failed with the error below. Identify which tool produced it and
which version of that tool is running in the deploy environment, check the
official docs for that version instead of guessing, then fix it. Error: ..."

(That wording matters: it triggers the agent's rule about checking real tool
versions instead of trusting memory.)

## 5. "Something on the page looks broken in Arabic (or in English)"

Paste to the AI:
"Page X looks broken in Arabic: describe what you see wrong. Open the page in
the browser in both /ar and /en, find the layout or translation problem, fix
it, and show me a screenshot of both languages looking right."

## 6. "A user (or I) can't sign in: lost the authenticator app for 2FA"

Most likely cause: two-factor authentication is on for that account and the
phone with the authenticator app is gone. Nobody is locked out forever.

If it is ANOTHER user: open your admin panel (`/app/admin/users`), open that
user, and press **Reset 2FA**. They can sign in again right away (first
factor only) and re-enable 2FA with a new phone from settings.

If it is YOUR OWN admin account: go to https://supabase.com/dashboard, open
**Authentication → Users**, find your account, and delete its MFA factor
there. Then sign in normally.

Paste to the AI:
"A user lost their two-factor device and cannot sign in. Walk me through
resetting their 2FA from the admin panel, and confirm they can sign in
afterwards."

## 7. "File uploads fail"

Check that migration 0012 ran, the user is signed in, the file is no larger
than 10 MB, and its MIME type is one of the allowlisted image, PDF, text, or CSV
types. The `uploads` bucket must remain private.

Paste to the AI:
"The reusable file uploader fails on page X. Check migration 0012, the storage
bucket and policies, the authenticated user folder, file size, and MIME type.
Do not make the bucket public."

## 8. "Background jobs stay queued or keep failing"

Confirm `CRON_SECRET` exists on the host and in GitHub Actions, `APP_URL` is a
GitHub Actions variable, migrations 0012, 0015, and 0016 ran, and
`SUPABASE_SERVICE_ROLE_KEY` is configured. Open the failed row server-side and
read `attempts`, `last_error`, and `run_after`.

Paste to the AI:
"Background jobs are not completing. Inspect the protected cron response and
the job's attempts, run_after, lease fields, and last_error. Confirm the
handler exists and keep the queue private."

## 9. "Lifetime codes, plan editing, credit changes, or admin search fail"

These features depend on the later migrations and the service-role key. Apply
all migrations through 0016 in order. Never put the service-role key in a
`NEXT_PUBLIC_` variable.

Paste to the AI:
"An admin parity feature fails. Identify its migration in
docs/parity-features.md, verify that migration and the server-only service-role
key, then test the exact action without weakening RLS."

## 10. "The Docker container is unhealthy"

Request `/api/health?shallow=1` inside the container. If it fails, the Next.js
process or port is the issue. If shallow mode works but `/api/health` fails,
the app is alive and Supabase connectivity is the problem.

Paste to the AI:
"My container is unhealthy. Compare shallow health with full database health,
inspect the standalone build and runtime environment, and fix the confirmed
layer without baking secrets into the image."

## 11. "Live chat is missing or appears when it should not"

Crisp loads only when `NEXT_PUBLIC_CRISP_WEBSITE_ID` exists at build time.
Remove it and rebuild to disable chat. WhatsApp is controlled separately in
`src/config/app.config.ts`.

Paste to the AI:
"Check whether Crisp and WhatsApp are independently configured. Verify Crisp
loads only with its public website id and do not remove or replace WhatsApp."

## The golden rules when anything goes wrong

1. Tell the agent WHAT you saw and WHERE (which page, which language, which
   button), not what you guess the cause is.
2. Never paste passwords or keys into the chat. The agent never needs them;
   it will tell you where to type them yourself.
3. Ask the agent to PROVE the fix: "show me the passing checks and a
   screenshot", not just "done".
4. If the agent goes in circles, say: "Stop. List three possible causes,
   check each one against the actual code or logs, and tell me which one is
   confirmed before changing anything."
