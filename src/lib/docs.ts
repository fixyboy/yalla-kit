import "server-only";

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Locale } from "@/config/app.config";

/**
 * Bilingual MDX docs. Pages live in src/content/docs/<locale>/<slug>.mdx;
 * the SAME slugs must exist in every locale (test-enforced, like the blog
 * and message parity). Doc data is a plain `export const metadata = {...}`
 * inside the MDX file (the @next/mdx way; no frontmatter parser needed)
 * and the file is loaded with a dynamic import, per the Next.js MDX guide.
 */
export interface DocMeta {
  title: string;
  description: string;
  /** Manual sidebar position, ascending; ties broken by title. */
  order: number;
  /** Optional grouping label, localized in each MDX file. */
  section?: string;
}

export interface DocListing extends DocMeta {
  slug: string;
}

const DOCS_DIR = join(process.cwd(), "src", "content", "docs");

export const DOC_SLUG_PATTERN =
  /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

function walkDocSlugs(directory: string, prefix = ""): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      return walkDocSlugs(join(directory, entry.name), relative);
    }
    if (!entry.isFile() || !entry.name.endsWith(".mdx")) return [];
    const slug = relative.replace(/\.mdx$/, "");
    return DOC_SLUG_PATTERN.test(slug) ? [slug] : [];
  });
}

export function getDocSlugs(locale: Locale): string[] {
  try {
    return walkDocSlugs(join(DOCS_DIR, locale));
  } catch {
    // No content directory yet: the docs index renders its empty state.
    return [];
  }
}

export async function getDocMeta(
  locale: Locale,
  slug: string,
): Promise<DocMeta | null> {
  if (!DOC_SLUG_PATTERN.test(slug)) return null;
  try {
    const mod = await import(`@/content/docs/${locale}/${slug}.mdx`);
    return (mod.metadata as DocMeta) ?? null;
  } catch {
    return null;
  }
}

export function getDocSource(locale: Locale, slug: string) {
  if (!DOC_SLUG_PATTERN.test(slug)) return null;
  try {
    return readFileSync(join(DOCS_DIR, locale, `${slug}.mdx`), "utf8");
  } catch {
    return null;
  }
}

export function getDocMarkdown(locale: Locale, slug: string) {
  const source = getDocSource(locale, slug);
  if (!source) return null;
  return source.replace(
    /^export const metadata\s*=\s*\{[\s\S]*?\};\s*/,
    "",
  );
}

export async function listDocs(locale: Locale): Promise<DocListing[]> {
  const docs = await Promise.all(
    getDocSlugs(locale).map(async (slug) => {
      const meta = await getDocMeta(locale, slug);
      return meta ? { slug, ...meta } : null;
    }),
  );
  return docs
    .filter((doc): doc is DocListing => doc !== null)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}
