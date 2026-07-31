import { describe, expect, it } from "vitest";
import {
  extractTableOfContents,
  slugifyHeading,
} from "@/lib/content-headings";

describe("content headings", () => {
  it("creates stable ids for English and Arabic headings", () => {
    expect(slugifyHeading("How it works? ")).toBe("how-it-works");
    expect(slugifyHeading("كيف يعمل المنتج؟")).toBe("كيف-يعمل-المنتج");
  });

  it("extracts h2 and h3 headings while ignoring code fences", () => {
    const source = [
      "## Start **here**",
      "### [Details](https://example.com)",
      "```md",
      "## Not a real heading",
      "```",
      "# Page title is excluded",
    ].join("\n");

    expect(extractTableOfContents(source)).toEqual([
      { id: "start-here", title: "Start here", level: 2 },
      { id: "details", title: "Details", level: 3 },
    ]);
  });
});
