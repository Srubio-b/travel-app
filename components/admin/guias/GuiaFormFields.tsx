"use client";

import { useActionState, useState, useRef } from "react";
import { slugify } from "@/lib/utils/slug";
import { AdminFormLayout } from "@/components/admin/ui/AdminFormLayout";
import { ImageUploader } from "@/components/admin/ui/ImageUploader";
import type { ActionResult, TravelGuide } from "@/types";
import type { UploadImageResult } from "@/app/actions/admin/destinos";

export type GuiaFormFieldsProps = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  uploadAction: (prev: UploadImageResult | null, formData: FormData) => Promise<UploadImageResult>;
  destinations: { id: string; name: string }[];
  initialData?: Partial<TravelGuide>;
  labels: {
    title: string;
    backLabel: string;
    formTitle: string;
    slug: string;
    slugHelper: string;
    excerpt: string;
    content: string;
    contentHelper: string;
    coverImage: string;
    destination: string;
    destinationNone: string;
    readingTime: string;
    isActive: string;
    publishNow: string;
    metaTitle: string;
    metaDescription: string;
    save: string;
    cancel: string;
    upload: string;
    change: string;
    remove: string;
    uploading: string;
    preview: string;
  };
  backHref: string;
};

function getPublicImageUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return path;
  return `${base}/storage/v1/object/public/package-images/${path}`;
}

export function GuiaFormFields({
  action,
  uploadAction,
  destinations,
  initialData,
  labels,
  backHref,
}: GuiaFormFieldsProps) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [coverPath, setCoverPath] = useState<string | null>(initialData?.cover_image_url ?? null);
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);
  const [publishNow, setPublishNow] = useState(!!initialData?.published_at);
  const slugManuallyEdited = useRef(!!initialData?.slug);

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTitle(val);
    if (!slugManuallyEdited.current) {
      setSlug(slugify(val));
    }
  };

  return (
    <form action={formAction}>
      {initialData?.id && <input type="hidden" name="id" value={initialData.id} />}
      <input type="hidden" name="cover_image_url" value={coverPath ?? ""} />

      <AdminFormLayout
        title={labels.title}
        backHref={backHref}
        backLabel={labels.backLabel}
        error={state && !state.success ? state.error : undefined}
        submitLabel={labels.save}
        cancelLabel={labels.cancel}
        isSubmitting={isPending}
      >
        <div>
          <label htmlFor="guia-title" className="mb-1 block text-sm font-medium text-fg">
            {labels.formTitle} <span className="text-destructive">*</span>
          </label>
          <input
            id="guia-title"
            name="title"
            type="text"
            required
            value={title}
            onChange={handleTitleChange}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label htmlFor="guia-slug" className="mb-1 block text-sm font-medium text-fg">
            {labels.slug}
          </label>
          <input
            id="guia-slug"
            name="slug"
            type="text"
            value={slug}
            onChange={(e) => {
              slugManuallyEdited.current = true;
              setSlug(e.target.value);
            }}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
          <p className="mt-1 text-xs text-muted-foreground">{labels.slugHelper}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="guia-destination" className="mb-1 block text-sm font-medium text-fg">
              {labels.destination}
            </label>
            <select
              id="guia-destination"
              name="destination_id"
              defaultValue={initialData?.destination_id ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            >
              <option value="">{labels.destinationNone}</option>
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="guia-reading-time" className="mb-1 block text-sm font-medium text-fg">
              {labels.readingTime}
            </label>
            <input
              id="guia-reading-time"
              name="reading_time_min"
              type="number"
              min={1}
              max={60}
              defaultValue={initialData?.reading_time_min ?? 4}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div>
          <label htmlFor="guia-excerpt" className="mb-1 block text-sm font-medium text-fg">
            {labels.excerpt} <span className="text-destructive">*</span>
          </label>
          <textarea
            id="guia-excerpt"
            name="excerpt"
            rows={2}
            required
            maxLength={400}
            defaultValue={initialData?.excerpt ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label htmlFor="guia-content" className="mb-1 block text-sm font-medium text-fg">
            {labels.content} <span className="text-destructive">*</span>
          </label>
          <textarea
            id="guia-content"
            name="content"
            rows={10}
            required
            defaultValue={initialData?.content ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
          <p className="mt-1 text-xs text-muted-foreground">{labels.contentHelper}</p>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-fg">{labels.coverImage}</label>
          <ImageUploader
            initialUrl={coverPath ? getPublicImageUrl(coverPath) : undefined}
            action={uploadAction}
            onSuccess={(info) => setCoverPath(info.path)}
            onRemove={() => setCoverPath(null)}
            labels={{
              upload: labels.upload,
              change: labels.change,
              remove: labels.remove,
              uploading: labels.uploading,
              preview: labels.preview,
            }}
          />
        </div>

        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-2">
            <input
              id="guia-is-active"
              name="is_active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary focus:ring-primary-subtle"
            />
            <label htmlFor="guia-is-active" className="text-sm font-medium text-fg">
              {labels.isActive}
            </label>
          </div>
          <div className="flex items-center gap-2">
            <input
              id="guia-publish-now"
              name="publish_now"
              type="checkbox"
              checked={publishNow}
              onChange={(e) => setPublishNow(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary focus:ring-primary-subtle"
            />
            <label htmlFor="guia-publish-now" className="text-sm font-medium text-fg">
              {labels.publishNow}
            </label>
          </div>
        </div>

        <div>
          <label htmlFor="guia-meta-title" className="mb-1 block text-sm font-medium text-fg">
            {labels.metaTitle}
          </label>
          <input
            id="guia-meta-title"
            name="meta_title"
            type="text"
            maxLength={70}
            defaultValue={initialData?.meta_title ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label htmlFor="guia-meta-description" className="mb-1 block text-sm font-medium text-fg">
            {labels.metaDescription}
          </label>
          <textarea
            id="guia-meta-description"
            name="meta_description"
            rows={2}
            maxLength={160}
            defaultValue={initialData?.meta_description ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>
      </AdminFormLayout>
    </form>
  );
}
