import "server-only";

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Locale } from "@/config/app.config";
import { extractTableOfContents } from "@/lib/content-headings";

/**
 * Bilingual MDX blog. Posts live in src/content/blog/<locale>/<slug>.mdx;
 * the SAME slugs must exist in every locale (test-enforced, like message
 * parity). Post data is a plain `export const metadata = {...}` inside the
 * MDX file (the @next/mdx way; no frontmatter parser needed) and the file
 * is loaded with a dynamic import, per the Next.js MDX guide.
 */
export interface PostMeta {
  title: string;
  description: string;
  /** ISO date (YYYY-MM-DD); used for sorting and display. */
  date: string;
  author?: string;
  /** Optional topic ids used to choose related posts. */
  tags?: string[];
}

export interface PostListing extends PostMeta {
  slug: string;
}

const BLOG_DIR = join(process.cwd(), "src", "content", "blog");

/** Slugs are file names: lowercase kebab-case only (also a URL guard). */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function getPostSlugs(locale: Locale): string[] {
  try {
    return readdirSync(join(BLOG_DIR, locale))
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => file.replace(/\.mdx$/, ""))
      .filter((slug) => SLUG_PATTERN.test(slug));
  } catch {
    // No content directory yet: the blog renders its empty state.
    return [];
  }
}

export async function getPostMeta(
  locale: Locale,
  slug: string,
): Promise<PostMeta | null> {
  if (!SLUG_PATTERN.test(slug)) return null;
  try {
    const mod = await import(`@/content/blog/${locale}/${slug}.mdx`);
    return (mod.metadata as PostMeta) ?? null;
  } catch {
    return null;
  }
}

export async function listPosts(locale: Locale): Promise<PostListing[]> {
  const posts = await Promise.all(
    getPostSlugs(locale).map(async (slug) => {
      const meta = await getPostMeta(locale, slug);
      return meta ? { slug, ...meta } : null;
    }),
  );
  return posts
    .filter((post): post is PostListing => post !== null)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPostSource(locale: Locale, slug: string) {
  if (!SLUG_PATTERN.test(slug)) return null;
  try {
    return readFileSync(join(BLOG_DIR, locale, `${slug}.mdx`), "utf8");
  } catch {
    return null;
  }
}

export function getPostTableOfContents(locale: Locale, slug: string) {
  const source = getPostSource(locale, slug);
  return source ? extractTableOfContents(source) : [];
}

export async function getRelatedPosts(
  locale: Locale,
  currentSlug: string,
  limit = 3,
) {
  const posts = await listPosts(locale);
  const current = posts.find((post) => post.slug === currentSlug);
  const currentTags = new Set(current?.tags ?? []);

  return posts
    .filter((post) => post.slug !== currentSlug)
    .map((post) => ({
      post,
      score: (post.tags ?? []).filter((tag) => currentTags.has(tag)).length,
    }))
    .sort(
      (a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date),
    )
    .slice(0, limit)
    .map(({ post }) => post);
}
