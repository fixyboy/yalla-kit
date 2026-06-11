# When Things Break - a guide for the founder

You do not need to debug anything yourself. Your job is to describe the problem
to your AI agent precisely; this page gives you the exact sentence to paste for
the five most common failures. Each fix starts by opening your project in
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
