export interface TableOfContentsItem {
  id: string;
  title: string;
  level: 2 | 3;
}

export function slugifyHeading(value: string) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/[\s-]+/g, "-");
}

function plainHeading(value: string) {
  return value
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .trim();
}

/** Extracts level-two and level-three headings, excluding code fences. */
export function extractTableOfContents(source: string) {
  const items: TableOfContentsItem[] = [];
  let insideFence = false;

  for (const line of source.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      insideFence = !insideFence;
      continue;
    }
    if (insideFence) continue;

    const match = line.match(/^(##|###)\s+(.+?)\s*#*\s*$/);
    if (!match) continue;
    const title = plainHeading(match[2]);
    const id = slugifyHeading(title);
    if (!id) continue;
    items.push({
      id,
      title,
      level: match[1].length as 2 | 3,
    });
  }

  return items;
}
