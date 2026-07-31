---
name: theme-handler
description: Change or customize the app's look - brand color themes (appConfig.theme presets), light/dark mode, and custom palettes. Use when the user wants different colors, a rebrand, a new theme, or asks about dark mode.
---

# Theme Handler

Two independent theme axes, do not confuse them:

1. **Light/dark/system** - per-user, runtime. next-themes `ThemeProvider` in
   `src/components/providers.tsx`, toggled from the sidebar user menu
   (`src/components/nav-user.tsx`). Dark mode is the `.dark` class on
   `<html>`; tokens live in the `.dark` block of `src/app/globals.css`.
2. **Brand color theme** - per-product, set once. `appConfig.theme` in
   `src/config/app.config.ts` picks a preset; the locale layout applies it
   as a `.theme-<name>` class on `<html>`. Presets live in the
   "Brand themes" section at the END of `globals.css`.

## Shipped presets

`neutral` (default), `ocean` (blue), `emerald` (green), `violet`, `sunset`
(orange), `rose`, `gold` (amber, dark text on primary). Each preset
overrides ONLY accent tokens (primary, ring, sidebar accent, chart colors)
in both light and dark; backgrounds stay neutral for contrast.

Preview: `pnpm dev` → `/ar/dev/ui` or `/en/dev/ui` → "brand themes"
section swaps themes live, with a light/dark toggle beside it.

## Switching the theme

One edit: `theme: "<name>"` in `src/config/app.config.ts`. That is what
/yalla does with the user's Phase 1 answer. Then verify in the browser in
BOTH modes and BOTH locales (colors are direction-neutral, but check
anyway per hard rule 5).

## Adding a custom theme

1. Copy an existing pair (`.theme-x` + `.dark.theme-x`) at the end of
   `globals.css`, rename, and change the OKLCH values. Keep the pair rule:
   the `.dark.theme-x` block must override every property the light block
   sets, or light values leak into dark mode. Keep the blocks after the
   `:root`/`.dark` definitions.
2. Add the name to `themes` in `src/config/app.config.ts` (the config test
   validates `appConfig.theme` is registered, and the gallery previewer
   picks it up automatically).
3. For a full custom palette (backgrounds too), generate tokens with
   https://tweakcn.com or the shadcn theme editor and paste the `:root` +
   `.dark` values INTO the preset blocks (not over the base blocks), so
   the neutral default keeps working.
4. Contrast rule: if the primary color is light (like gold/amber), use a
   dark `--primary-foreground`; check both modes.

## Hard rules

- Never hardcode colors in components; always token utilities
  (`bg-primary`, `text-muted-foreground`...). A hex value in JSX is a bug
  (exceptions: the OAuth brand SVGs and decorative gradient props like
  shine-border's `color`).
- Fonts are NOT themes: the dual Latin/Arabic stack lives in
  `src/app/[locale]/layout.tsx` + `--font-sans` in `globals.css`.
