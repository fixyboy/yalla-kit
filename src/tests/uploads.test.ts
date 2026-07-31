import { describe, expect, it } from "vitest";
import {
  sanitizeUploadFilename,
  sanitizeUploadFolder,
  validateUploadFile,
} from "@/lib/uploads/files";

describe("upload helpers", () => {
  it("keeps safe Unicode names while removing path and shell syntax", () => {
    expect(sanitizeUploadFilename("  تقرير يوليو (final).PDF ")).toBe(
      "تقرير-يوليو-final.pdf",
    );
    expect(sanitizeUploadFilename("../../invoice<script>.csv")).toBe(
      "invoice-script.csv",
    );
  });

  it("normalizes caller-provided folders into a relative storage path", () => {
    expect(sanitizeUploadFolder("projects/My Product///briefs")).toBe(
      "projects/My-Product/briefs",
    );
    expect(sanitizeUploadFolder("../../")).toBe("files");
  });

  it("checks size and the migration allowlist before upload", () => {
    expect(validateUploadFile({ size: 10, type: "application/pdf" }, 100)).toBeNull();
    expect(validateUploadFile({ size: 101, type: "application/pdf" }, 100)).toBe("size");
    expect(validateUploadFile({ size: 10, type: "text/html" }, 100)).toBe("type");
  });
});
