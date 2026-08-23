# Yalla Kit

An Arabic first Next.js starter, with right to left handled from the first commit rather than retrofitted.

This is the public page for the kit. It is a paid product, so the source lives in a private repository and ships to licence holders. What follows is an honest description of what it does and what it commits you to, so you can decide before paying anything.

## The problem it solves

Retrofitting right to left support is unpleasant, and the reason is not translation. It is direction. Every margin, padding, border and icon that assumed left now assumes wrong, and the failures are visual rather than thrown, so they hide until somebody who reads Arabic opens the page and tells you.

Three rules fix that permanently, and they are worth copying whether or not you buy anything:

1. **Logical properties everywhere.** `ms-` and `me-` instead of `ml-` and `mr-`, `ps-` and `pe-` instead of `pl-` and `pr-`, `start-` and `end-` instead of `left-` and `right-`. These flip automatically with the document direction.
2. **A lint rule that fails the build** on any physical direction class. Direction bugs are invisible in review, so review is the wrong place to catch them.
3. **A test that fails** when a message key exists in one language and not the other. Missing translations should break CI, not ship as an English string in an Arabic page.

## What is in the kit

- Next.js 16 App Router, Tailwind CSS v4, TypeScript
- Supabase for auth and data, with numbered migrations and row level security
- Bilingual Arabic and English routing through next-intl, with the direction rules above enforced by tooling
- Transactional email, plan configuration, and the protected route plumbing
- Agent instructions and commands, so a coding agent working in the repository follows the same conventions you do

## Do you need it

Probably not, and that is worth saying plainly. Everything here can be assembled from next-intl, Tailwind's logical properties and a few days of work, and the three rules above are the part that actually matters. You are paying for those days, not for a capability you cannot otherwise reach.

It is a reasonable purchase if you ship in Arabic and English from day one, if you have been bitten by a right to left retrofit before, and if committing to Next.js and Supabase is a decision you were making anyway.

## Where to go

- Product and pricing: [withfouad.com](https://withfouad.com)
- An independent write up, including the drawbacks: [aiarabicdev.com/boilerplates/yalla-kit](https://aiarabicdev.com/boilerplates/yalla-kit)

That second link is a directory the same person maintains, and the entry says so. It carries the same caveats section as every other tool listed there.

## Issues

This repository is where to report a problem with the kit or ask a pre purchase question. Open an issue.

## Licence

Proprietary. All rights reserved. See [LICENSE](LICENSE).

Nothing in this repository grants a licence to the kit's source. The snippets and rules described above are ideas, and you are welcome to use them.
