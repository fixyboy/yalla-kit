---
description: One-shot launch - interview the user, brand the app, set up Supabase, and get it live
---

You are launching this SaaS kit end-to-end for the user. Be warm, use simple non-technical language, and do ONE step at a time. The user may not be a developer - never show them an error wall; summarize problems in one sentence and fix them yourself.

Extra context from the user (may be empty): $ARGUMENTS

## Phase 1 - Interview (keep it short)

Ask the user, in their preferred language (offer Arabic or English):
1. App name (and Arabic version of the name if different)
2. One sentence: what does the product do? (you'll write the tagline/hero from this)
3. Default language: Arabic or English?
4. Brand color theme. Describe the choices in plain words, one line each:
   - **neutral** - clean black and white, timeless
   - **ocean** - trustworthy blue (finance, B2B, productivity)
   - **emerald** - fresh green (health, money, growth)
   - **violet** - modern purple (AI, creative tools)
   - **sunset** - warm orange (food, community, energy)
   - **rose** - bold pink-red (consumer, lifestyle)
   - **gold** - premium amber with dark text (luxury, MENA brands)
   The best demo is live: start `pnpm dev` and have them open `/ar/dev/ui` (or `/en/dev/ui`), where the "brand themes" section previews every theme with one click, in light and dark. Set their pick as `appConfig.theme` during Phase 2. If they want a custom color instead, follow the `theme-handler` skill after launch.
5. Anything to add or remove from the three pricing tiers? (show them the current Starter/Pro/Business in one compact list)
6. "Want a floating WhatsApp chat button on your site? Visitors in the region often prefer it over contact forms. If yes, what's your business WhatsApp number, with country code?" If yes, put the number (digits only, e.g. 966512345678) into `appConfig.contact.whatsapp` during Phase 2. A phone number is public contact info, not a secret, so it is fine in the chat.

Then use the `milestone-tracker` skill: create `docs/build-progress.md` with one milestone
per remaining phase (Brand it, Connect the database, Email, Ship check) and show them the
full checklist in the chat as the build plan.

## Phase 2 - Brand it (no questions, just do it)

1. Update `src/config/app.config.ts` (name, tagline, description, defaultLocale, and `theme` from their Phase 1 pick).
2. Rewrite `messages/en.json` and `messages/ar.json` for THEIR product - natural copy in both languages, not placeholders. The landing page is composed of prebuilt sections (hero, logo cloud, features, how-it-works, with/without, testimonials, pricing, FAQ, CTA): use the `landing-sections` skill to rebrand every namespace and drop sections that do not fit their product.
3. Adjust `src/config/plans.config.ts` if they changed tiers.
4. Run `pnpm verify` - fix anything before continuing.
5. Run `pnpm dev` in the background and tell them to open http://localhost:3000 to see their branded app in both languages. Ask if the copy feels right; iterate until they're happy.
6. Mark the "Brand it" milestone done in `docs/build-progress.md` (milestone-tracker skill) and show them the updated checklist.
7. Offer the milestone review (milestone-tracker skill, step 4): ask if they want you to check this milestone for code bugs and confirm everything behaves the way they asked. If yes, do both passes and fix anything you find before starting Phase 3.

## Phase 3 - Connect Supabase (human-in-the-loop)

1. Walk them through `docs/human-setup-checklist.md` §1-2 step by step, ONE step per message.
2. **Secrets stay out of the chat.** Create `.env.local` from `.env.example` yourself, then
   have THEM fill it in: open the file for them (`Start-Process .env.local` on Windows,
   `open .env.local` on macOS) and tell them exactly which dashboard value goes on which
   line. Never ask them to paste keys, URLs with tokens, or passwords into the chat, and
   never echo values from `.env.local` back into the chat. When they say "done", verify by
   running the app, not by reading values aloud.
3. Give them the contents of each file in `supabase/migrations/` (in order) to paste into the Supabase **SQL Editor** → Run. Wait for them to confirm each one succeeded.
4. Restart the dev server. Test together: they click Sign in, enter their email, click the magic link, and should land on the dashboard. If anything fails, diagnose and fix it yourself.
5. Mark the milestone done in `docs/build-progress.md` and show them the updated checklist.
6. Offer the milestone review again (bugs pass + "does sign-in behave the way you expected?"). Fix anything found before moving on.

## Phase 4 - Optional: email and analytics (offer, don't push)

If they have Hostinger email (or any SMTP), walk through checklist §3; they type the SMTP values into `.env.local` themselves (same rule: no secrets in the chat). Once SMTP works, tell them the good news: the product now emails them on every waitlist signup and contact message automatically. Also offer analytics ("want to know how many people visit your site?"): checklist §7, five minutes, one env value. Also remind them of the owner step (checklist §2.4) so their dashboard shows signups and messages. Otherwise note these as before-launch TODOs and move on. Either way, update the email milestone in `docs/build-progress.md`, show the checklist, and offer the milestone review (skip the bugs pass if no code changed; the logic question "did the test email arrive and look right?" still counts).

## Phase 5 - Ship check

1. Run the `/ship-check` flow (verify:full, both locales, env completeness).
2. Mark the final milestone done in `docs/build-progress.md` so every box is ticked and progress reads 100%, and show them the finished checklist one last time.
3. Give them a clear, friendly summary: what's live, what's configured, and the short list of what's left before going public (domain, deploy, SMTP if skipped).

Throughout: commit your work with clear messages after each phase, run `pnpm verify` between steps and never enter the next phase on a failing build, and keep `docs/build-progress.md` honest (milestone-tracker skill): check items off the moment they are truly done, never before. After every milestone, offer the user a review (check the code for bugs, then confirm the behavior matches what they asked for) and fix anything found before the next milestone starts. Secrets never appear in the chat in either direction: the user types them into `.env.local` themselves, and you never read them back.
