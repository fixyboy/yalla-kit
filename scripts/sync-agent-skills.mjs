// Regenerates .agents/skills (the Codex skill discovery directory) from the
// authoritative sources: .claude/skills/*/SKILL.md and .claude/commands/*.md.
// Each generated skill is a THIN POINTER: real trigger description in the
// frontmatter (so Codex's implicit skill selection works), one-paragraph body
// that defers to the source file. No content is duplicated, so nothing can
// drift; src/tests/agent-skills-parity.test.ts fails the build if this was
// not re-run after adding a skill or command.
//
// Run with: pnpm sync:agents

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const SKILLS_SRC = join(ROOT, ".claude", "skills");
const COMMANDS_SRC = join(ROOT, ".claude", "commands");
const OUT = join(ROOT, ".agents", "skills");

/** Pulls the (single-line or folded) description out of YAML frontmatter. */
function readDescription(markdown) {
  const frontmatter = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatter) return null;
  const match = frontmatter[1].match(/^description:\s*(.+(?:\r?\n[ \t]+.+)*)/m);
  return match ? match[1].replace(/\s+/g, " ").trim() : null;
}

/** Emits a YAML-safe folded block so descriptions may contain colons. */
function foldedYaml(text) {
  return `>-\n  ${text.replace(/\r?\n/g, " ")}`;
}

function writePointer(name, description, sourcePath, kind) {
  const dir = join(OUT, name);
  mkdirSync(dir, { recursive: true });
  const body =
    kind === "command"
      ? `This is a guided workflow. Open \`${sourcePath}\` in this repository and follow it step by step, treating it as a checklist; do not improvise around it. Also read \`AGENTS.md\` first, it is the contract for this repo.`
      : `The authoritative guide lives at \`${sourcePath}\` in this repository. Read that file fully and follow it before acting; this entry only exists so the skill is discoverable here. Also read \`AGENTS.md\` first, it is the contract for this repo.`;
  writeFileSync(
    join(dir, "SKILL.md"),
    `---\nname: ${name}\ndescription: ${foldedYaml(description)}\n---\n\n${body}\n`,
    "utf8",
  );
}

rmSync(OUT, { recursive: true, force: true });

let count = 0;

for (const entry of readdirSync(SKILLS_SRC, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const source = join(SKILLS_SRC, entry.name, "SKILL.md");
  let markdown;
  try {
    markdown = readFileSync(source, "utf8");
  } catch {
    continue;
  }
  const description = readDescription(markdown);
  if (!description) {
    console.warn(`skip (no description): ${entry.name}`);
    continue;
  }
  writePointer(
    entry.name,
    description,
    `.claude/skills/${entry.name}/SKILL.md`,
    "skill",
  );
  count += 1;
}

for (const file of readdirSync(COMMANDS_SRC)) {
  if (!file.endsWith(".md")) continue;
  const name = file.replace(/\.md$/, "");
  const markdown = readFileSync(join(COMMANDS_SRC, file), "utf8");
  const description =
    readDescription(markdown) ?? `Run the ${name} workflow for this repo.`;
  writePointer(name, description, `.claude/commands/${file}`, "command");
  count += 1;
}

console.log(`Wrote ${count} pointer skills to .agents/skills`);
