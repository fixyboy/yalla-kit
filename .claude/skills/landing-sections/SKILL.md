---
name: landing-sections
description: Compose or rebrand marketing pages from the prebuilt bilingual sections in src/components/sections. Use when building a landing page, changing hero/testimonials/FAQ/pricing copy, reordering sections, or adding a new marketing section.
---

# Landing Sections

This is a catalog for YOU, the building agent. Every marketing section is prebuilt,
RTL-safe, and bilingual. To rebrand a site you normally never touch the components:
you edit `messages/en.json` and `messages/ar.json` (same keys, both files, real Arabic).

## The catalog

All sections live in `src/components/sections/` and are exported from its `index.ts`.
Each one reads its own message namespace; none take copy as props.

| Component | Namespace | What it is | When to drop it |
|---|---|---|---|
| `Hero` | `home` | Animated title/subtitle + two CTA buttons | Never; every landing page needs it |
| `LogoCloud` | `sections.logoCloud` | Auto-scrolling "built with" strip of real stack logos (SVG marks in `src/components/logos/`) | Keep as "built with" until the product has real customer logos, then swap the `stack` array in the component and reword the title |
| `FeaturesGrid` | `home.features` | 3 feature cards with lucide icons (icon map inside the component) | Product has one feature; fold it into the hero |
| `HowItWorks` | `sections.howItWorks` | Numbered steps | Product is self-explanatory |
| `WithWithout` | `sections.withWithout` | Pain vs relief comparison columns | No clear "before" pain to contrast |
| `Testimonials` | `sections.testimonials` | Quote cards with avatar initials | No quotes yet; do NOT invent real-sounding people for a real product |
| `PricingSection` | `pricing` + `src/config/plans.config.ts` | Plan cards with a monthly/annual toggle. Prices in the config, copy in messages. Also used by `/pricing` (pass `showHeading={false}` there) | Product is free or pricing page only |
| `Faq` | `sections.faq` | Accordion of question/answer pairs | Fewer than 3 real questions |
| `Cta` | `waitlist` | Border-beam card with the working waitlist form | Product has open sign-up; swap the form for a sign-in button |
| `Footer` | `sections.footer` + `common` | Brand, nav links, copyright | Never |

Recommended order: Hero, LogoCloud, FeaturesGrid, HowItWorks, WithWithout,
Testimonials, PricingSection, Faq, Cta, Footer. See the live composition in
`src/app/[locale]/(website)/page.tsx`.

## Animated building blocks (for new sections)

In `src/components/ui/`: `marquee` and `infinite-slider` (both auto-mirror under RTL,
no props needed), `text-effect` (staggered text reveal), `animated-group` (staggered
children), `border-beam` (animated border highlight). The marquee keyframes and the
RTL flip live in `src/app/globals.css`.

## Rebranding for a user's product

1. Rewrite the namespaces above in `messages/en.json` AND `messages/ar.json` in the
   same edit (parity is test-enforced). Natural copy for THEIR product, not placeholders.
2. Arrays (brands, steps, items, with/without) can change length; keep en and ar the
   same length and order.
3. Pricing numbers change in `plans.config.ts` only; pricing copy in messages.
4. Drop sections that do not fit (table above) by removing them from the page; do not
   leave empty namespaces behind, delete unused ones from BOTH message files.

## Adding a new section

1. New file in `src/components/sections/`, export it from `index.ts`.
2. Server component unless it holds state; read copy via `getTranslations`, arrays via
   `t.raw(...)`.
3. New namespace under `sections.*` in both message files.
4. Logical classes only (`ms-`/`me-`/`ps-`/`pe-`/`text-start`); check `/ar` in the
   browser, animations included.

## Hard rules

- Copy lives in messages, never in the component.
- `pnpm verify` must pass after every step of the work, not just at the end. Never
  move to the next step on a red build.
- No em or en dashes anywhere.
