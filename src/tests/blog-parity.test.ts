import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appConfig } from "@/config/app.config";

/**
 * The blog follows the kit's bilingual rule: every post slug must exist
 * in EVERY locale (src/content/blog/<locale>/<slug>.mdx), and every post
 * must export its metadata. Mirrors the messages-parity test.
 */
const BLOG_DIR = join(process.cwd(), "src", "content", "blog");

function slugsOf(locale: string): string[] {
  try {
    return readdirSync(join(BLOG_DIR, locale))
      .filter((file) => file.endsWith(".mdx"))
      .sort();
  } catch {
    return [];
  }
}

describe("blog parity", () => {
  const [first, ...rest] = appConfig.i18n.locales;
  const reference = slugsOf(first);

  it("every locale has the same post slugs", () => {
    for (const locale of rest) {
      expect(slugsOf(locale), `posts differ between ${first} and ${locale}`).toEqual(
        reference,
      );
    }
  });

  it("every post exports metadata with title, description, and date", () => {
    for (const locale of appConfig.i18n.locales) {
      for (const file of slugsOf(locale)) {
        const source = readFileSync(join(BLOG_DIR, locale, file), "utf8");
        expect(source, `${locale}/${file} misses metadata export`).toMatch(
          /export const metadata\s*=/,
        );
        for (const key of ["title", "description", "date"]) {
          expect(source, `${locale}/${file} misses metadata.${key}`).toMatch(
            new RegExp(`${key}\\s*:`),
          );
        }
        const date = source.match(/date\s*:\s*"(\d{4}-\d{2}-\d{2})"/);
        expect(date, `${locale}/${file} date must be YYYY-MM-DD`).not.toBeNull();
      }
    }
  });

  it("slugs are lowercase kebab-case (they become URLs)", () => {
    for (const file of reference) {
      expect(file.replace(/\.mdx$/, "")).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });
});
