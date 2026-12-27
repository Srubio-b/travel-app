"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import type { UploadImageResult } from "@/app/actions/admin/paquetes";

export type GalleryImageItem = {
  url: string;
  altText: string;
};

function getPublicImageUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return path;
  return `${base}/storage/v1/object/public/package-images/${path}`;
}

export type ImageGalleryProps = {
  images: GalleryImageItem[];
  onChange: (items: GalleryImageItem[]) => void;
  uploadAction: (prev: UploadImageResult | null, formData: FormData) => Promise<UploadImageResult>;
  labels: {
    upload: string;
    change: string;
    remove: string;
    uploading: string;
    primary: string;
    alt: string;
    altPlaceholder: string;
    moveLeft: string;
    moveRight: string;
    setPrimary: string;
    count: string;
  };
};

/**
 * Multi-image gallery manager without nested <form>: supports immediate upload,
 * left/right reordering, setting primary photo, deletion, and SEO alt_text editing.
 */
export function ImageGallery({ images, onChange, uploadAction, labels }: ImageGalleryProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      const result = await uploadAction(null, formData);
      if (result.success && result.path) {
        if (!images.some((img) => img.url === result.path)) {
          onChange([...images, { url: result.path, altText: "" }]);
        }
      } else {
        setError(result.error ?? "Error al subir la imagen.");
      }

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    });
  };

  const handleRemove = (url: string) => {
    onChange(images.filter((item) => item.url !== url));
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const handleSetPrimary = (index: number) => {
    if (index === 0 || index >= images.length) return;
    const picked = images[index];
    const rest = images.filter((_, idx) => idx !== index);
    onChange([picked, ...rest]);
  };

  const handleAltChange = (index: number, altText: string) => {
    const next = images.map((item, idx) => (idx === index ? { ...item, altText } : item));
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {images.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((item, i) => (
            <div
              key={item.url}
              className="flex flex-col gap-2 rounded-xl border border-border bg-bg p-2.5"
            >
              <div className="group relative h-32 w-full overflow-hidden rounded-lg">
                <Image
                  src={getPublicImageUrl(item.url)}
                  alt={item.altText || labels.alt.replace("{n}", (i + 1).toString())}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  loading="lazy"
                  className="object-cover"
                />
                {i === 0 && (
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    {labels.primary}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(item.url)}
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-fg transition-colors hover:bg-destructive-subtle hover:text-destructive"
                  aria-label={labels.remove}
                >
                  &times;
                </button>
                <span className="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                  #{i + 1}
                </span>
              </div>

              {/* Alt text input */}
              <input
                type="text"
                value={item.altText}
                maxLength={160}
                onChange={(e) => handleAltChange(i, e.target.value)}
                placeholder={labels.altPlaceholder}
                aria-label={`${labels.alt.replace("{n}", (i + 1).toString())} — ${labels.altPlaceholder}`}
                className="w-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />

              {/* Reorder & set primary controls */}
              <div className="flex items-center justify-between gap-1 text-xs">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMove(i, -1)}
                    disabled={i === 0}
                    aria-label={labels.moveLeft}
                    title={labels.moveLeft}
                    className="rounded border border-border px-2 py-1 text-fg transition-colors hover:bg-surface-subtle disabled:opacity-40"
                  >
                    &larr;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(i, 1)}
                    disabled={i === images.length - 1}
                    aria-label={labels.moveRight}
                    title={labels.moveRight}
                    className="rounded border border-border px-2 py-1 text-fg transition-colors hover:bg-surface-subtle disabled:opacity-40"
                  >
                    &rarr;
                  </button>
                </div>

                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSetPrimary(i)}
                    className="rounded px-2 py-1 font-medium text-primary transition-colors hover:bg-primary-subtle"
                  >
                    {labels.setPrimary}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-fg transition-colors hover:bg-surface-subtle ${
            isPending ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <span>{isPending ? labels.uploading : labels.upload}</span>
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

      {images.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {labels.count.replace("{count}", images.length.toString())}
        </p>
      )}
    </div>
  );
}
