"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FileUp, Trash2, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_UPLOAD_MAX_BYTES,
  sanitizeUploadFilename,
  sanitizeUploadFolder,
  uploadMimeTypes,
  validateUploadFile,
} from "@/lib/uploads/files";
import { Button } from "@/components/ui/button";

export interface UploadedFile {
  name: string;
  path: string;
  size: number;
  type: string;
}

export function FileUploader({
  folder = "files",
  maxBytes = DEFAULT_UPLOAD_MAX_BYTES,
  maxFiles = 5,
  onFilesChange,
}: {
  folder?: string;
  maxBytes?: number;
  maxFiles?: number;
  onFilesChange?: (files: UploadedFile[]) => void;
}) {
  const t = useTranslations("uploads");
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function commit(next: UploadedFile[]) {
    setFiles(next);
    onFilesChange?.(next);
  }

  async function upload(selected: FileList | File[]) {
    const candidates = Array.from(selected).slice(0, maxFiles - files.length);
    if (candidates.length === 0) return;
    setError(null);
    setUploading(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError(t("signInRequired"));
        return;
      }

      const completed: UploadedFile[] = [];
      for (const file of candidates) {
        const invalid = validateUploadFile(file, maxBytes);
        if (invalid === "size") {
          setError(t("tooLarge"));
          continue;
        }
        if (invalid === "type") {
          setError(t("unsupportedType"));
          continue;
        }

        const safeName = sanitizeUploadFilename(file.name);
        const path = `${user.id}/${sanitizeUploadFolder(folder)}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("uploads")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) {
          setError(t("uploadError"));
          continue;
        }
        completed.push({
          name: file.name,
          path,
          size: file.size,
          type: file.type,
        });
      }

      if (completed.length > 0) commit([...files, ...completed]);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove(file: UploadedFile) {
    setError(null);
    const supabase = createClient();
    const { error: removeError } = await supabase.storage
      .from("uploads")
      .remove([file.path]);
    if (removeError) {
      setError(t("removeError"));
      return;
    }
    commit(files.filter((item) => item.path !== file.path));
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple={maxFiles > 1}
        accept={uploadMimeTypes.join(",")}
        className="sr-only"
        onChange={(event) => event.target.files && void upload(event.target.files)}
      />
      <button
        type="button"
        disabled={uploading || files.length >= maxFiles}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void upload(event.dataTransfer.files);
        }}
        className={`flex w-full flex-col items-center rounded-xl border border-dashed p-8 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          dragging ? "border-primary bg-primary/5" : "hover:bg-muted/40"
        }`}
      >
        <UploadCloud className="size-8 text-muted-foreground" />
        <span className="mt-3 text-sm font-medium">
          {uploading ? t("uploading") : t("dropTitle")}
        </span>
        <span className="mt-1 text-xs text-muted-foreground">
          {t("dropHint", {
            size: Math.floor(maxBytes / (1024 * 1024)),
            count: maxFiles,
          })}
        </span>
      </button>

      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}

      {files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {files.map((file) => (
            <li
              key={file.path}
              className="flex items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileUp className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("fileSize", { size: Math.ceil(file.size / 1024) })}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={t("remove")}
                onClick={() => void remove(file)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
