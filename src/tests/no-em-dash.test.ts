import { describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * House style: no em dashes (U+2014) or en dashes (U+2013) anywhere in
 * the repo: code, comments, docs, or UI copy in any language. Use a
 * comma, colon, period, parentheses, or a plain hyphen instead.
 */

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

// Unicode escapes so this file does not flag itself.
const DASH_RE = /[\u2013\u2014]/;

const EXCLUDED = [
  "pnpm-lock.yaml",
  // impeccable's detector scripts use the em dash character as
  // detection DATA (it flags em-dash overuse in copy). Removing it
  // there would break the detector itself.
  ".claude/skills/impeccable/scripts/",
];

// Directories the filesystem fallback never descends into.
const SKIP_DIRS = new Set([
  ".git",
  ".next",
  ".vercel",
  ".firecrawl",
  "node_modules",
  "coverage",
  "out",
  "build",
  "test-results",
  "playwright-report",
]);

// Files with no reviewable text content.
const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|svg|woff2?|ttf|otf|eot|mp4|webm|mp3|pdf|zip)$/i;

/**
 * Tracked files according to git. Returns null when git is unavailable or
 * this is not a checkout, which is exactly the case inside an extracted
 * release archive: the buyer still gets a real check via walk() below.
 */
function gitFiles(): string[] | null {
  try {
    return execSync("git ls-files", {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
      .split("\n")
      .filter(Boolean);
  } catch {
    return null;
  }
}

function walk(dir: string, prefix = ""): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      found.push(...walk(join(dir, entry.name), rel));
    } else if (entry.isFile() && !BINARY.test(entry.name)) {
      found.push(rel);
    }
  }
  return found;
}

function filesToCheck(): string[] {
  return (gitFiles() ?? walk(ROOT)).filter(
    (f) => !EXCLUDED.some((e) => f === e || f.startsWith(e)),
  );
}

describe("typography", () => {
  it("contains no em or en dashes in any repo file", () => {
    const offenders: string[] = [];
    const files = filesToCheck();

    // A wrong file list would make this test vacuously green.
    expect(files.length, "found no files to check").toBeGreaterThan(100);

    for (const file of files) {
      let content: string;
      try {
        content = readFileSync(join(ROOT, file), "utf8");
      } catch {
        continue;
      }
      if (!DASH_RE.test(content)) continue;

      content.split("\n").forEach((line, index) => {
        if (DASH_RE.test(line)) {
          offenders.push(`${file}:${index + 1}`);
        }
      });
    }

    expect(
      offenders,
      `Em/en dashes found. Replace with a plain hyphen, comma, colon, or rewrite:\n${offenders.join("\n")}`,
    ).toEqual([]);
  });
});
