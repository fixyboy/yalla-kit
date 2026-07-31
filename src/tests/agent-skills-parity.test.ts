import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Codex discovers repo skills from .agents/skills; ours are thin pointers
 * generated from .claude/skills and .claude/commands by
 * scripts/sync-agent-skills.mjs. This test fails the build when a skill or
 * command was added/removed without re-running `pnpm sync:agents`, so the
 * Claude and Codex surfaces can never drift apart.
 */
const ROOT = process.cwd();
const SKILLS_SRC = join(ROOT, ".claude", "skills");
const COMMANDS_SRC = join(ROOT, ".claude", "commands");
const GENERATED = join(ROOT, ".agents", "skills");

function expectedNames(): string[] {
  const skills = readdirSync(SKILLS_SRC, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        existsSync(join(SKILLS_SRC, entry.name, "SKILL.md")),
    )
    .map((entry) => entry.name);
  const commands = readdirSync(COMMANDS_SRC)
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.replace(/\.md$/, ""));
  return [...skills, ...commands].sort();
}

describe("codex pointer skills (.agents/skills)", () => {
  it("mirror every .claude skill and command exactly", () => {
    const generated = readdirSync(GENERATED, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    expect(generated, "run `pnpm sync:agents` after adding/removing skills or commands").toEqual(
      expectedNames(),
    );
  });

  it("every pointer has a real description and points home", () => {
    for (const name of expectedNames()) {
      // Normalize CRLF so the frontmatter pattern matches on a Windows
      // checkout or an extracted release archive too.
      const content = readFileSync(
        join(GENERATED, name, "SKILL.md"),
        "utf8",
      ).replace(/\r\n/g, "\n");
      expect(content, `${name} misses frontmatter description`).toMatch(
        /description: >-\n {2}\S/,
      );
      expect(content, `${name} misses the pointer to its source`).toContain(
        ".claude/",
      );
    }
  });
});
