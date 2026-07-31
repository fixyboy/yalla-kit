---
name: blog-creator
description: Write, edit, or manage bilingual blog posts (MDX). Use when the user wants a blog post, article, announcement, or changelog entry, or asks how the blog works.
---

# Blog Creator

Every post is TWO MDX files with the SAME slug, one per locale (the
blog-parity test fails the build otherwise):

- `src/content/blog/en/<slug>.mdx`
- `src/content/blog/ar/<slug>.mdx`

## Post format

```mdx
export const metadata = {
  title: "Post title",
  description: "One sentence that makes someone click.",
  date: "2026-07-08",
  author: "Author name",
};

Body in markdown/MDX. GFM works (tables, task lists, strikethrough).
```

Rules:

1. **Slug = file name**, lowercase kebab-case only (`launch-week-1`, not
   `Launch Week 1`); it becomes the URL `/blog/<slug>` in both locales.
2. **metadata is a plain JS export** (the @next/mdx way): title,
   description, and date ("YYYY-MM-DD") are required; author optional.
   The parity test checks all three.
3. **Write real Arabic**, not a machine-flavored translation of the
   English. Adapt idioms; keep code blocks, slugs, and product names as-is.
4. **No em or en dashes** (hard rule 6 covers content too).
5. Standard markdown only unless a component is registered in
   `src/mdx-components.tsx`. Do not import components inside posts.
6. New posts appear automatically on `/blog`, sorted by date, and in the
   sitemap. Nothing else to wire.

## Where things live

Loader `src/lib/blog.ts`; pages `src/app/[locale]/(website)/blog/`;
MDX config `next.config.ts` (Turbopack needs plugin names as STRINGS);
prose styling via `@tailwindcss/typography` + RTL overrides in
`globals.css`; parity test `src/tests/blog-parity.test.ts`.

## Definition of done

Both locale files written, `pnpm verify` green, and the post checked in
the browser at `/ar/blog/<slug>` AND `/en/blog/<slug>` (lists indent on
the correct side in Arabic, table renders, date formats per locale).
