"use client";

import { useActionState, useState, useRef } from "react";
import { slugify } from "@/lib/utils/slug";
import { AdminFormLayout } from "@/components/admin/ui/AdminFormLayout";
import { DestinoMultiSelect } from "@/components/admin/paquetes/DestinoMultiSelect";
import { ImageGallery, type GalleryImageItem } from "@/components/admin/paquetes/ImageGallery";
import { ItineraryEditor } from "@/components/admin/paquetes/ItineraryEditor";
import { PACKAGE_EXPERIENCE_TAGS } from "@/lib/config/tags";
import type { ActionResult, PackageItineraryDay } from "@/types";
import type { UploadImageResult } from "@/app/actions/admin/paquetes";

export type PaqueteFormFieldsProps = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  uploadAction: (prev: UploadImageResult | null, formData: FormData) => Promise<UploadImageResult>;
  initialData?: {
    id?: string;
    title?: string;
    slug?: string;
    description?: string;
    includes?: string | null;
    excludes?: string | null;
    duration_days?: number;
    is_national?: boolean;
    includes_flights?: boolean;
    tags?: string[];
    price_cop?: number;
    is_active?: boolean;
    published_at?: string | null;
    meta_title?: string | null;
    meta_description?: string | null;
    video_url?: string | null;
    provider_id?: string | null;
    departure_city?: string | null;
    season_label?: string | null;
    valid_from?: string | null;
    valid_until?: string | null;
    min_travelers?: number;
    itinerary?: PackageItineraryDay[];
    destination_ids?: string[];
    images?: GalleryImageItem[];
  };
  destinations: { id: string; name: string }[];
  providers: { id: string; name: string }[];
  labels: {
    title: string;
    backLabel: string;
    formTitle: string;
    slug: string;
    slugHelper: string;
    description: string;
    includes: string;
    excludes: string;
    duration: string;
    isNational: string;
    includesFlights: string;
    tags: string;
    tagsHelper: string;
    tagLabels: Record<string, string>;
    price: string;
    isActive: string;
    publishNow: string;
    destinations: string;
    destinosSearch: string;
    destinosCount: string;
    destinosEmpty: string;
    images: string;
    imagesCount: string;
    imagePrimary: string;
    imageAlt: string;
    imageAltPlaceholder: string;
    moveLeft: string;
    moveRight: string;
    setPrimary: string;
    videoUrl: string;
    videoUrlPlaceholder: string;
    provider: string;
    providerNone: string;
    departureCity: string;
    departureCityPlaceholder: string;
    seasonLabel: string;
    seasonLabelPlaceholder: string;
    validFrom: string;
    validUntil: string;
    minTravelers: string;
    itinerary: string;
    itineraryAddDay: string;
    itineraryRemoveDay: string;
    itineraryDayLabel: string;
    itineraryDayTitlePlaceholder: string;
    itineraryDayDescPlaceholder: string;
    itineraryEmpty: string;
    moveUp: string;
    moveDown: string;
    metaTitle: string;
    metaDescription: string;
    save: string;
    cancel: string;
    upload: string;
    change: string;
    remove: string;
    uploading: string;
  };
  backHref: string;
};

export function PaqueteFormFields({
  action,
  uploadAction,
  initialData,
  destinations,
  providers,
  labels,
  backHref,
}: PaqueteFormFieldsProps) {
  const [state, formAction, isPending] = useActionState(action, null);

  const [title, setTitle] = useState(initialData?.title ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const slugManuallyEdited = useRef(!!initialData?.slug);

  const [selectedDestIds, setSelectedDestIds] = useState<string[]>(
    initialData?.destination_ids ?? [],
  );
  const [images, setImages] = useState<GalleryImageItem[]>(initialData?.images ?? []);
  const [itinerary, setItinerary] = useState<PackageItineraryDay[]>(initialData?.itinerary ?? []);
  const [isNational, setIsNational] = useState(initialData?.is_national ?? true);
  const [includesFlights, setIncludesFlights] = useState(initialData?.includes_flights ?? false);
  const [selectedTags, setSelectedTags] = useState<string[]>(initialData?.tags ?? []);
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);
  const [publishNow, setPublishNow] = useState(!!initialData?.published_at);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag].slice(0, 8),
    );
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    if (!slugManuallyEdited.current) {
      setSlug(slugify(newTitle));
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    slugManuallyEdited.current = true;
    setSlug(e.target.value);
  };

  return (
    <form action={formAction}>
      {initialData?.id && <input type="hidden" name="id" value={initialData.id} />}
      <input type="hidden" name="destination_ids" value={JSON.stringify(selectedDestIds)} />
      <input type="hidden" name="image_items" value={JSON.stringify(images)} />
      <input type="hidden" name="itinerary" value={JSON.stringify(itinerary)} />
      <input type="hidden" name="tags" value={JSON.stringify(selectedTags)} />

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
          <label htmlFor="paquete-title" className="mb-1 block text-sm font-medium text-fg">
            {labels.formTitle} <span className="text-destructive">*</span>
          </label>
          <input
            id="paquete-title"
            name="title"
            type="text"
            required
            value={title}
            onChange={handleTitleChange}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label htmlFor="paquete-slug" className="mb-1 block text-sm font-medium text-fg">
            {labels.slug}
          </label>
          <input
            id="paquete-slug"
            name="slug"
            type="text"
            value={slug}
            onChange={handleSlugChange}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
          <p className="mt-1 text-xs text-muted-foreground">{labels.slugHelper}</p>
        </div>

        <div>
          <label htmlFor="paquete-description" className="mb-1 block text-sm font-medium text-fg">
            {labels.description} <span className="text-destructive">*</span>
          </label>
          <textarea
            id="paquete-description"
            name="description"
            rows={4}
            required
            defaultValue={initialData?.description ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label htmlFor="paquete-includes" className="mb-1 block text-sm font-medium text-fg">
            {labels.includes}
          </label>
          <textarea
            id="paquete-includes"
            name="includes"
            rows={3}
            defaultValue={initialData?.includes ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label htmlFor="paquete-excludes" className="mb-1 block text-sm font-medium text-fg">
            {labels.excludes}
          </label>
          <textarea
            id="paquete-excludes"
            name="excludes"
            rows={3}
            defaultValue={initialData?.excludes ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="paquete-price" className="mb-1 block text-sm font-medium text-fg">
              {labels.price} (COP) <span className="text-destructive">*</span>
            </label>
            <input
              id="paquete-price"
              name="price_cop"
              type="number"
              min={0}
              step={100}
              required
              defaultValue={initialData?.price_cop ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
          <div>
            <label htmlFor="paquete-duration" className="mb-1 block text-sm font-medium text-fg">
              {labels.duration} <span className="text-destructive">*</span>
            </label>
            <input
              id="paquete-duration"
              name="duration_days"
              type="number"
              min={1}
              required
              defaultValue={initialData?.duration_days ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-2">
            <input
              id="paquete-is-national"
              name="is_national"
              type="checkbox"
              checked={isNational}
              onChange={(e) => setIsNational(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary focus:ring-primary-subtle"
            />
            <label htmlFor="paquete-is-national" className="text-sm font-medium text-fg">
              {labels.isNational}
            </label>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="paquete-includes-flights"
              name="includes_flights"
              type="checkbox"
              checked={includesFlights}
              onChange={(e) => setIncludesFlights(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary focus:ring-primary-subtle"
            />
            <label htmlFor="paquete-includes-flights" className="text-sm font-medium text-fg">
              {labels.includesFlights}
            </label>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="paquete-is-active"
              name="is_active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary focus:ring-primary-subtle"
            />
            <label htmlFor="paquete-is-active" className="text-sm font-medium text-fg">
              {labels.isActive}
            </label>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="paquete-publish-now"
              name="publish_now"
              type="checkbox"
              checked={publishNow}
              onChange={(e) => setPublishNow(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-primary focus:ring-primary-subtle"
            />
            <label htmlFor="paquete-publish-now" className="text-sm font-medium text-fg">
              {labels.publishNow}
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-fg">
            {labels.destinations} <span className="text-destructive">*</span>
          </label>
          <DestinoMultiSelect
            destinations={destinations}
            selectedIds={selectedDestIds}
            onChange={setSelectedDestIds}
            labels={{
              search: labels.destinosSearch,
              count: labels.destinosCount,
              empty: labels.destinosEmpty,
            }}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-fg">{labels.tags}</label>
          <div className="flex flex-wrap gap-2">
            {PACKAGE_EXPERIENCE_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-bg text-fg hover:border-primary/50"
                  }`}
                >
                  {labels.tagLabels[tag] ?? tag}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{labels.tagsHelper}</p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-fg">{labels.images}</label>
          <ImageGallery
            images={images}
            onChange={setImages}
            uploadAction={uploadAction}
            labels={{
              upload: labels.upload,
              change: labels.change,
              remove: labels.remove,
              uploading: labels.uploading,
              primary: labels.imagePrimary,
              alt: labels.imageAlt,
              altPlaceholder: labels.imageAltPlaceholder,
              moveLeft: labels.moveLeft,
              moveRight: labels.moveRight,
              setPrimary: labels.setPrimary,
              count: labels.imagesCount,
            }}
          />
        </div>

        <div>
          <label htmlFor="paquete-video-url" className="mb-1 block text-sm font-medium text-fg">
            {labels.videoUrl}
          </label>
          <input
            id="paquete-video-url"
            name="video_url"
            type="text"
            placeholder={labels.videoUrlPlaceholder}
            defaultValue={initialData?.video_url ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="paquete-provider" className="mb-1 block text-sm font-medium text-fg">
              {labels.provider}
            </label>
            <select
              id="paquete-provider"
              name="provider_id"
              defaultValue={initialData?.provider_id ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            >
              <option value="">{labels.providerNone}</option>
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="paquete-min-travelers"
              className="mb-1 block text-sm font-medium text-fg"
            >
              {labels.minTravelers}
            </label>
            <input
              id="paquete-min-travelers"
              name="min_travelers"
              type="number"
              min={1}
              max={50}
              defaultValue={initialData?.min_travelers ?? 1}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="paquete-departure-city"
              className="mb-1 block text-sm font-medium text-fg"
            >
              {labels.departureCity}
            </label>
            <input
              id="paquete-departure-city"
              name="departure_city"
              type="text"
              maxLength={120}
              placeholder={labels.departureCityPlaceholder}
              defaultValue={initialData?.departure_city ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
          <div>
            <label htmlFor="paquete-season" className="mb-1 block text-sm font-medium text-fg">
              {labels.seasonLabel}
            </label>
            <input
              id="paquete-season"
              name="season_label"
              type="text"
              maxLength={120}
              placeholder={labels.seasonLabelPlaceholder}
              defaultValue={initialData?.season_label ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="paquete-valid-from" className="mb-1 block text-sm font-medium text-fg">
              {labels.validFrom}
            </label>
            <input
              id="paquete-valid-from"
              name="valid_from"
              type="date"
              defaultValue={initialData?.valid_from ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
          <div>
            <label htmlFor="paquete-valid-until" className="mb-1 block text-sm font-medium text-fg">
              {labels.validUntil}
            </label>
            <input
              id="paquete-valid-until"
              name="valid_until"
              type="date"
              defaultValue={initialData?.valid_until ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-fg">{labels.itinerary}</label>
          <ItineraryEditor
            days={itinerary}
            onChange={setItinerary}
            labels={{
              addDay: labels.itineraryAddDay,
              removeDay: labels.itineraryRemoveDay,
              dayLabel: labels.itineraryDayLabel,
              titlePlaceholder: labels.itineraryDayTitlePlaceholder,
              descPlaceholder: labels.itineraryDayDescPlaceholder,
              empty: labels.itineraryEmpty,
              moveUp: labels.moveUp,
              moveDown: labels.moveDown,
            }}
          />
        </div>

        <div>
          <label htmlFor="paquete-meta-title" className="mb-1 block text-sm font-medium text-fg">
            {labels.metaTitle}
          </label>
          <input
            id="paquete-meta-title"
            name="meta_title"
            type="text"
            maxLength={70}
            defaultValue={initialData?.meta_title ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label
            htmlFor="paquete-meta-description"
            className="mb-1 block text-sm font-medium text-fg"
          >
            {labels.metaDescription}
          </label>
          <textarea
            id="paquete-meta-description"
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
