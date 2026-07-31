import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appConfig } from "@/config/app.config";

/**
 * The docs follow the kit's bilingual rule: every doc slug must exist
 * in EVERY locale (src/content/docs/<locale>/<slug>.mdx), and every doc
 * must export its metadata. Mirrors the blog-parity test.
 */
const DOCS_DIR = join(process.cwd(), "src", "content", "docs");

function slugsOf(locale: string): string[] {
  try {
    const walk = (directory: string, prefix = ""): string[] =>
      readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          return walk(join(directory, entry.name), relative);
        }
        return entry.isFile() && entry.name.endsWith(".mdx") ? [relative] : [];
      });
    return walk(join(DOCS_DIR, locale)).sort();
  } catch {
    return [];
  }
}

describe("docs parity", () => {
  const [first, ...rest] = appConfig.i18n.locales;
  const reference = slugsOf(first);

  it("every locale has the same doc slugs", () => {
    for (const locale of rest) {
      expect(slugsOf(locale), `docs differ between ${first} and ${locale}`).toEqual(
        reference,
      );
    }
  });

  it("every doc exports metadata with title, description, and order", () => {
    for (const locale of appConfig.i18n.locales) {
      for (const file of slugsOf(locale)) {
        const source = readFileSync(join(DOCS_DIR, locale, file), "utf8");
        expect(source, `${locale}/${file} misses metadata export`).toMatch(
          /export const metadata\s*=/,
        );
        for (const key of ["title", "description", "order"]) {
          expect(source, `${locale}/${file} misses metadata.${key}`).toMatch(
            new RegExp(`${key}\\s*:`),
          );
        }
        const order = source.match(/order\s*:\s*\d+/);
        expect(order, `${locale}/${file} order must be a number`).not.toBeNull();
      }
    }
  });

  it("slugs are lowercase kebab-case (they become URLs)", () => {
    for (const file of reference) {
      expect(file.replace(/\.mdx$/, "")).toMatch(
        /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/,
      );
    }
  });
});
