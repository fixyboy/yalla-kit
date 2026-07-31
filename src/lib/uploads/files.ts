export const uploadMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "text/csv",
] as const;

export const DEFAULT_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;

export function sanitizeUploadFilename(value: string) {
  const normalized = value.normalize("NFKC").trim();
  const extensionIndex = normalized.lastIndexOf(".");
  const rawBase = extensionIndex > 0 ? normalized.slice(0, extensionIndex) : normalized;
  const rawExtension = extensionIndex > 0 ? normalized.slice(extensionIndex + 1) : "";
  const base = rawBase
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "file";
  const extension = rawExtension.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10);
  return extension ? `${base}.${extension.toLowerCase()}` : base;
}

export function sanitizeUploadFolder(value: string) {
  return value
    .split("/")
    .map((segment) =>
      segment
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, ""),
    )
    .filter(Boolean)
    .slice(0, 4)
    .join("/") || "files";
}

export function validateUploadFile(
  file: Pick<File, "size" | "type">,
  maxBytes = DEFAULT_UPLOAD_MAX_BYTES,
) {
  if (file.size <= 0 || file.size > maxBytes) return "size" as const;
  if (!(uploadMimeTypes as readonly string[]).includes(file.type)) {
    return "type" as const;
  }
  return null;
}
