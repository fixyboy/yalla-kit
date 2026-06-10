---
name: rtl-ui
description: Build RTL-safe UI with Tailwind and shadcn/ui components. Use when creating or editing any component, page layout, or styling - especially spacing, alignment, borders, or positioning.
---

# RTL-Safe UI

This kit is Arabic-first: every layout must work in BOTH `dir="rtl"` and `dir="ltr"`. ESLint blocks physical direction classes - do not disable the rule, fix the class.

## Class translation table

| ❌ Physical (banned) | ✅ Logical (use this) |
|---|---|
| `ml-*` / `mr-*` | `ms-*` / `me-*` |
| `pl-*` / `pr-*` | `ps-*` / `pe-*` |
| `left-*` / `right-*` | `start-*` / `end-*` |
| `text-left` / `text-right` | `text-start` / `text-end` |
| `rounded-l-*` / `rounded-r-*` | `rounded-s-*` / `rounded-e-*` |
| `border-l-*` / `border-r-*` | `border-s-*` / `border-e-*` |

`flex`, `grid`, and `gap-*` are direction-safe already. Icons that imply direction (arrows, chevrons) should flip: use `rtl:rotate-180` or pick direction-neutral icons.

## shadcn/ui

- Components live in `src/components/ui/` - generated with shadcn's RTL preset (logical properties), Radix primitives wrapped in `Direction.Provider` (see `src/components/providers.tsx`), so popovers/dropdowns position correctly in RTL.
- Add new components with: `pnpm dlx shadcn@latest add <name> -y`
- After adding, run `pnpm lint` - if a generated component uses physical classes, convert them per the table above.

## Inputs that stay LTR

Emails, URLs, phone numbers are always LTR even in Arabic UI: add `dir="ltr"` to those specific inputs (see the sign-in form).

## Verify

`pnpm verify`, then visually check `/ar` - spacing, alignment, and any directional icons.
