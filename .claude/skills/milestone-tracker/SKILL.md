---
name: milestone-tracker
description: Visual build progress for the user. Use at the start of any guided build (/yalla or any multi-phase task) to create docs/build-progress.md, and again every time a milestone finishes to check items off and show the updated checklist to the user.
---

# Milestone Tracker

Non-technical users cannot follow your terminal. This skill gives them one simple
markdown checklist: every finished milestone gets its items ticked, and you show them
the updated checklist right away.

## Where it lives

`docs/build-progress.md` - one file, plain markdown, nothing else. It is part of the
project: commit it with the rest of your work.

## Format

```markdown
# Build Progress: {App Name}

{One friendly sentence about what is being built.}

**Progress: {done} of {total} tasks, {done} of {total} milestones**

## ✅ 1. {Milestone title} (done 14:32)
- [x] First thing the user got
- [x] Second thing the user got

## 🔨 2. {Milestone title} (building now)
- [x] Already finished item
- [ ] Item being built

## ⏳ 3. {Milestone title} (waiting)
- [ ] Future item
```

Status markers: exactly one milestone is 🔨 (building now) at a time; finished ones are ✅
with the finish time; the rest are ⏳ (waiting). Keep the progress line at the top correct
on every edit.

## Lifecycle

### 1. Create (once, as soon as you know the project name)

Write `docs/build-progress.md` in the format above:

- one milestone per phase of your plan (4 to 7 is the sweet spot),
- 2 to 6 short checklist items per milestone, written so a non-developer understands them
  ("Your app speaks Arabic and English", not "configured next-intl routing"),
- all visible text in the user's language (Arabic if they chose Arabic),
- first milestone 🔨, the rest ⏳.

Show the full checklist in the chat and tell the user this is the build plan.

### 2. Update (the moment a milestone finishes, not in batches)

1. Tick every `- [ ]` of the finished milestone to `- [x]`.
2. Change its marker to ✅ and add the local time, like `(done 14:32)`.
3. Move 🔨 to the next milestone.
4. Recalculate the progress line at the top.
5. You may tick individual items mid-milestone as they finish; that is encouraged.

### 3. Show

Every time you update the file, render the FULL updated checklist in the chat so the user
sees what just got checked off, and say in one warm sentence what was finished. When the
last milestone is done, every box must be `[x]` and the progress line reads 100%; celebrate
briefly and tell them the project is ready.

### 4. Offer a review (after every milestone)

Right after showing the updated checklist, ask the user one simple question:
"Want me to review this milestone before we move on? I will check the code for bugs and
make sure everything works the way you asked."

If they say yes, do two passes and report back in plain, non-technical language:

1. **Code review (bugs).** Re-read every file this milestone touched and hunt for real
   bugs: broken imports, wrong conditions, missing awaits, unhandled errors, hardcoded
   strings, RTL violations. Fix everything you find yourself, then run `pnpm verify`
   again and, if behavior changed, recheck in the browser.
2. **Logic review (is everything okay).** Compare what was built against what the user
   asked for. Describe the behavior in one short paragraph ("when a visitor clicks X,
   Y happens") and ask if that matches what they wanted. If it does not, adjust it now,
   before the next milestone starts.

When the review is clean, or the fixes are done and verified, say so in one sentence and
move on. If they say no to the review, just continue to the next milestone. Either way,
anything the review changed must keep `docs/build-progress.md` honest.

## Hard rules

- Plain markdown only. No HTML files, no extra pages, no scripts.
- Checklist items describe outcomes the user can recognize, not internal file paths.
- Never tick an item before it is truly done and verified.
- Never mark a milestone done while the build is red: `pnpm verify` must pass at the
  moment you tick it.
- House style applies: no em or en dashes anywhere (test-enforced).
