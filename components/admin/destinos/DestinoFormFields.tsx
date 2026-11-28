"use client";

import { useActionState, useState, useRef } from "react";
import { slugify } from "@/lib/utils/slug";
import { AdminFormLayout } from "@/components/admin/ui/AdminFormLayout";
import { ImageUploader } from "@/components/admin/ui/ImageUploader";
import type { ActionResult } from "@/types";
import type { UploadImageResult } from "@/app/actions/admin/destinos";

export type DestinoFormFieldsProps = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  uploadAction: (prev: UploadImageResult | null, formData: FormData) => Promise<UploadImageResult>;
  initialData?: {
    id?: string;
    name?: string;
    slug?: string;
    description?: string | null;
    country?: string;
    region?: string | null;
    image_url?: string | null;
    hero_image_url?: string | null;
    video_url?: string | null;
    is_active?: boolean;
    meta_title?: string | null;
    meta_description?: string | null;
  };
  labels: {
    title: string;
    backLabel: string;
    name: string;
    slug: string;
    slugHelper: string;
    description: string;
    descriptionHelper: string;
    country: string;
    region: string;
    image: string;
    heroImage: string;
    videoUrl: string;
    videoUrlPlaceholder: string;
    isActive: string;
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

export function DestinoFormFields({
  action,
  uploadAction,
  initialData,
  labels,
  backHref,
}: DestinoFormFieldsProps) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [imagePath, setImagePath] = useState<string | null>(initialData?.image_url ?? null);
  const [heroImagePath, setHeroImagePath] = useState<string | null>(
    initialData?.hero_image_url ?? null,
  );

  const [name, setName] = useState(initialData?.name ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);
  const slugManuallyEdited = useRef(!!initialData?.slug);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setName(newName);
    if (!slugManuallyEdited.current) {
      setSlug(slugify(newName));
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    slugManuallyEdited.current = true;
    setSlug(e.target.value);
  };

  return (
    <form action={formAction}>
      {initialData?.id && <input type="hidden" name="id" value={initialData.id} />}
      <input type="hidden" name="image_url" value={imagePath ?? ""} />
      <input type="hidden" name="hero_image_url" value={heroImagePath ?? ""} />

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
          <label htmlFor="destino-name" className="mb-1 block text-sm font-medium text-fg">
            {labels.name} <span className="text-destructive">*</span>
          </label>
          <input
            id="destino-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={handleNameChange}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label htmlFor="destino-slug" className="mb-1 block text-sm font-medium text-fg">
            {labels.slug}
          </label>
          <input
            id="destino-slug"
            name="slug"
            type="text"
            value={slug}
            onChange={handleSlugChange}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
          <p className="mt-1 text-xs text-muted-foreground">{labels.slugHelper}</p>
        </div>

        <div>
          <label htmlFor="destino-description" className="mb-1 block text-sm font-medium text-fg">
            {labels.description}
          </label>
          <textarea
            id="destino-description"
            name="description"
            rows={6}
            defaultValue={initialData?.description ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
          <p className="mt-1 text-xs text-muted-foreground">{labels.descriptionHelper}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="destino-country" className="mb-1 block text-sm font-medium text-fg">
              {labels.country} <span className="text-destructive">*</span>
            </label>
            <input
              id="destino-country"
              name="country"
              type="text"
              required
              defaultValue={initialData?.country ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>

          <div>
            <label htmlFor="destino-region" className="mb-1 block text-sm font-medium text-fg">
              {labels.region}
            </label>
            <input
              id="destino-region"
              name="region"
              type="text"
              defaultValue={initialData?.region ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-fg">{labels.image}</label>
            <ImageUploader
              initialUrl={imagePath ? getPublicImageUrl(imagePath) : undefined}
              action={uploadAction}
              onSuccess={(info) => setImagePath(info.path)}
              onRemove={() => setImagePath(null)}
              labels={{
                upload: labels.upload,
                change: labels.change,
                remove: labels.remove,
                uploading: labels.uploading,
                preview: labels.preview,
              }}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-fg">{labels.heroImage}</label>
            <ImageUploader
              initialUrl={heroImagePath ? getPublicImageUrl(heroImagePath) : undefined}
              action={uploadAction}
              onSuccess={(info) => setHeroImagePath(info.path)}
              onRemove={() => setHeroImagePath(null)}
              labels={{
                upload: labels.upload,
                change: labels.change,
                remove: labels.remove,
                uploading: labels.uploading,
                preview: labels.preview,
              }}
            />
          </div>
        </div>

        <div>
          <label htmlFor="destino-video-url" className="mb-1 block text-sm font-medium text-fg">
            {labels.videoUrl}
          </label>
          <input
            id="destino-video-url"
            name="video_url"
            type="text"
            placeholder={labels.videoUrlPlaceholder}
            defaultValue={initialData?.video_url ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            id="destino-is-active"
            name="is_active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-primary focus:ring-primary-subtle"
          />
          <label htmlFor="destino-is-active" className="text-sm font-medium text-fg">
            {labels.isActive}
          </label>
        </div>

        <div>
          <label htmlFor="destino-meta-title" className="mb-1 block text-sm font-medium text-fg">
            {labels.metaTitle}
          </label>
          <input
            id="destino-meta-title"
            name="meta_title"
            type="text"
            maxLength={70}
            defaultValue={initialData?.meta_title ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label
            htmlFor="destino-meta-description"
            className="mb-1 block text-sm font-medium text-fg"
          >
            {labels.metaDescription}
          </label>
          <textarea
            id="destino-meta-description"
            name="meta_description"
            rows={2}
            maxLength={160}
            defaultValue={initialData?.meta_description ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>
      </AdminFormLayout>
    </form>
  );
}
