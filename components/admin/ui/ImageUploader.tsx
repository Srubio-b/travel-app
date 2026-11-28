"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";

export type UploadResult = {
  success: boolean;
  url?: string;
  path?: string;
  error?: string;
};

export type ImageUploaderProps = {
  initialUrl?: string;
  action: (prev: UploadResult | null, formData: FormData) => Promise<UploadResult>;
  onSuccess?: (info: { url: string; path: string }) => void;
  onRemove?: () => void;
  labels: {
    upload: string;
    change: string;
    remove: string;
    uploading: string;
    preview: string;
  };
};

/**
 * Single-image uploader using imperative Server Action invocation (no nested <form>).
 */
export function ImageUploader({
  initialUrl,
  action,
  onSuccess,
  onRemove,
  labels,
}: ImageUploaderProps) {
  const [preview, setPreview] = useState<string | null>(initialUrl ?? null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    const localPreview = URL.createObjectURL(file);
    setPreview(localPreview);

    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      const result = await action(null, formData);
      URL.revokeObjectURL(localPreview);

      if (result.success && result.url && result.path) {
        setPreview(result.url);
        onSuccess?.({ url: result.url, path: result.path });
      } else {
        setPreview(initialUrl ?? null);
        setError(result.error ?? "Error al subir la imagen.");
      }

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    });
  };

  const handleRemove = () => {
    setPreview(null);
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onRemove?.();
  };

  return (
    <div className="space-y-3">
      {preview ? (
        <div className="relative inline-block h-40 w-60">
          <Image
            src={preview}
            alt={labels.preview}
            width={240}
            height={160}
            unoptimized={preview.startsWith("data:") || preview.startsWith("blob:")}
            className="h-40 w-60 rounded-lg border border-border object-cover"
          />
          <button
            type="button"
            onClick={handleRemove}
            disabled={isPending}
            className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-bg text-xs text-muted-foreground transition-colors hover:bg-destructive-subtle hover:text-destructive disabled:opacity-50"
            aria-label={labels.remove}
          >
            &times;
          </button>
        </div>
      ) : (
        <div className="flex h-40 w-60 items-center justify-center rounded-lg border-2 border-dashed border-border bg-surface-subtle text-sm text-muted-foreground">
          {labels.upload}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-subtle ${
            isPending ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <span>{isPending ? labels.uploading : preview ? labels.change : labels.upload}</span>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            disabled={isPending}
            className="sr-only"
          />
        </label>

        {error && (
          <span className="text-sm text-destructive" role="alert">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
