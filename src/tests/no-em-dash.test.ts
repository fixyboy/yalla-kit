import { describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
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

function trackedFiles(): string[] {
  return execSync("git ls-files", { cwd: ROOT, encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .filter((f) => !EXCLUDED.some((e) => f === e || f.startsWith(e)));
}

describe("typography", () => {
  it("contains no em or en dashes in any tracked file", () => {
    const offenders: string[] = [];

    for (const file of trackedFiles()) {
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
