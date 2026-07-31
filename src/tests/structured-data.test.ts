import { describe, expect, it } from "vitest";
import { serializeStructuredData } from "@/components/structured-data";

describe("structured data", () => {
  it("serializes schema values and neutralizes script-closing markup", () => {
    const serialized = serializeStructuredData({
      name: "Yalla Kit",
      value: "</script><script>alert(1)</script>",
    });

    expect(JSON.parse(serialized)).toEqual({
      name: "Yalla Kit",
      value: "</script><script>alert(1)</script>",
    });
    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
  });
});
