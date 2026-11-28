import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { updatePaquete, uploadPaqueteImage } from "@/app/actions/admin/paquetes";
import { createDeparture, deleteDeparture } from "@/app/actions/admin/departures";
import { PaqueteFormFields } from "@/components/admin/paquetes/PaqueteFormFields";
import { DeparturesManager } from "@/components/admin/paquetes/DeparturesManager";
import { PACKAGE_EXPERIENCE_TAGS } from "@/lib/config/tags";
import type { PackageDeparture, PackageItineraryDay, TravelPackage } from "@/types";

/* ──────────────────────────────────────────────
 * Types
 * ────────────────────────────────────────────── */

type Props = {
  params: Promise<{ locale: string; id: string }>;
};

/* ──────────────────────────────────────────────
 * Page
 * ────────────────────────────────────────────── */

export default async function EditarPaquetePage({ params }: Props) {
  const { locale, id } = await params;

  // Auth guard
  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const [ft, pt, ct] = await Promise.all([
    getTranslations("admin.paquetes.form"),
    getTranslations("admin.paquetes"),
    getTranslations("catalog"),
  ]);

  const tagLabels = Object.fromEntries(
    PACKAGE_EXPERIENCE_TAGS.map((tag) => [tag, ct(`tags.${tag}`)]),
  );

  const adminClient = createAdminClient();

  // Fetch package by ID
  const { data: pkg, error } = await adminClient
    .from("travel_packages")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle<TravelPackage>();

  if (error || !pkg) {
    notFound();
  }

  // Fetch associated destinations, gallery images, active destinations & providers
  const [
    { data: packageDests },
    { data: packageImages },
    { data: destinations },
    { data: providers },
    { data: departuresRows, error: departuresError },
  ] = await Promise.all([
    adminClient
      .from("package_destinations")
      .select("destination_id")
      .eq("package_id", id)
      .order("display_order", { ascending: true }),
    adminClient
      .from("package_images")
      .select("url, alt_text, is_primary, display_order")
      .eq("package_id", id)
      .order("display_order", { ascending: true }),
    adminClient
      .from("destinations")
      .select("id, name")
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("name", { ascending: true }),
    adminClient
      .from("providers")
      .select("id, name")
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("name", { ascending: true }),
    adminClient
      .from("package_departures")
      .select("*")
      .eq("package_id", id)
      .order("departure_date", { ascending: true })
      .returns<PackageDeparture[]>(),
  ]);

  const departuresMissing =
    departuresError?.code === "42P01" || departuresError?.code === "PGRST205";
  const departures: PackageDeparture[] = departuresMissing ? [] : (departuresRows ?? []);

  const destinationIds = (packageDests ?? []).map((pd) => pd.destination_id);
  const images = (packageImages ?? [])
    .sort((a, b) => a.display_order - b.display_order)
    .map((img) => ({ url: img.url, altText: img.alt_text ?? "" }));
  const rawItinerary = (pkg as TravelPackage & { itinerary?: unknown }).itinerary;
  const itinerary: PackageItineraryDay[] = Array.isArray(rawItinerary)
    ? rawItinerary.filter(
        (d): d is PackageItineraryDay =>
          typeof d === "object" &&
          d !== null &&
          typeof d.day === "number" &&
          typeof d.title === "string" &&
          typeof d.description === "string",
      )
    : [];

  return (
    <div className="space-y-12">
      <PaqueteFormFields
        action={updatePaquete}
        uploadAction={uploadPaqueteImage}
        initialData={{
          id: pkg.id,
          title: pkg.title,
          slug: pkg.slug,
          description: pkg.description,
          includes: pkg.what_includes,
          excludes: pkg.what_excludes,
          duration_days: pkg.duration_days,
          is_national: pkg.is_national,
          includes_flights: Boolean(pkg.includes_flights),
          tags: Array.isArray(pkg.tags) ? pkg.tags : [],
          price_cop: pkg.price,
          is_active: pkg.is_active,
          published_at: pkg.published_at,
          meta_title: (pkg as TravelPackage & { meta_title?: string | null }).meta_title ?? null,
          meta_description:
            (pkg as TravelPackage & { meta_description?: string | null }).meta_description ?? null,
          video_url: (pkg as TravelPackage & { video_url?: string | null }).video_url ?? null,
          provider_id: (pkg as TravelPackage & { provider_id?: string | null }).provider_id ?? null,
          departure_city:
            (pkg as TravelPackage & { departure_city?: string | null }).departure_city ?? null,
          season_label:
            (pkg as TravelPackage & { season_label?: string | null }).season_label ?? null,
          valid_from: (pkg as TravelPackage & { valid_from?: string | null }).valid_from ?? null,
          valid_until: (pkg as TravelPackage & { valid_until?: string | null }).valid_until ?? null,
          min_travelers: (pkg as TravelPackage & { min_travelers?: number }).min_travelers ?? 1,
          itinerary,
          destination_ids: destinationIds,
          images,
        }}
        destinations={destinations ?? []}
        providers={providers ?? []}
        backHref={`/${locale}/admin/paquetes`}
        labels={{
          title: pt("edit"),
          backLabel: `← ${pt("title")}`,
          formTitle: ft("title"),
          slug: ft("slug"),
          slugHelper: ft("slugHelper"),
          description: ft("description"),
          includes: ft("includes"),
          excludes: ft("excludes"),
          duration: ft("duration"),
          isNational: ft("isNational"),
          includesFlights: ft("includesFlights"),
          tags: ft("tags"),
          tagsHelper: ft("tagsHelper"),
          tagLabels,
          price: ft("price"),
          isActive: ft("isActive"),
          publishNow: ft("publishNow"),
          destinations: ft("destinations"),
          destinosSearch: ft("destinosSearch"),
          destinosCount: ft("destinosCount"),
          destinosEmpty: ft("destinosEmpty"),
          images: ft("images"),
          imagesCount: ft("imagesCount"),
          imagePrimary: ft("imagePrimary"),
          imageAlt: ft("imageAlt"),
          imageAltPlaceholder: ft("imageAltPlaceholder"),
          moveLeft: ft("moveLeft"),
          moveRight: ft("moveRight"),
          setPrimary: ft("setPrimary"),
          videoUrl: ft("videoUrl"),
          videoUrlPlaceholder: ft("videoUrlPlaceholder"),
          provider: ft("provider"),
          providerNone: ft("providerNone"),
          departureCity: ft("departureCity"),
          departureCityPlaceholder: ft("departureCityPlaceholder"),
          seasonLabel: ft("seasonLabel"),
          seasonLabelPlaceholder: ft("seasonLabelPlaceholder"),
          validFrom: ft("validFrom"),
          validUntil: ft("validUntil"),
          minTravelers: ft("minTravelers"),
          itinerary: ft("itinerary"),
          itineraryAddDay: ft("itineraryAddDay"),
          itineraryRemoveDay: ft("itineraryRemoveDay"),
          itineraryDayLabel: ft("itineraryDayLabel"),
          itineraryDayTitlePlaceholder: ft("itineraryDayTitlePlaceholder"),
          itineraryDayDescPlaceholder: ft("itineraryDayDescPlaceholder"),
          itineraryEmpty: ft("itineraryEmpty"),
          moveUp: ft("moveUp"),
          moveDown: ft("moveDown"),
          metaTitle: ft("metaTitle"),
          metaDescription: ft("metaDescription"),
          save: ft("saveChanges"),
          cancel: ft("cancel"),
          upload: ft("upload"),
          change: ft("change"),
          remove: ft("remove"),
          uploading: ft("uploading"),
        }}
      />

      <DeparturesManager
        packageId={pkg.id}
        departures={departures}
        migrationMissing={departuresMissing}
        createAction={createDeparture}
        deleteAction={deleteDeparture}
        labels={{
          title: pt("departures.title"),
          subtitle: pt("departures.subtitle"),
          departureDate: pt("departures.departureDate"),
          returnDate: pt("departures.returnDate"),
          totalSeats: pt("departures.totalSeats"),
          priceOverride: pt("departures.priceOverride"),
          notes: pt("departures.notes"),
          addCta: pt("departures.addCta"),
          adding: pt("departures.adding"),
          empty: pt("departures.empty"),
          seatsSummary: pt("departures.seatsSummary"),
          deleteCta: pt("departures.deleteCta"),
          migrationNotice: pt("departures.migrationNotice"),
          statusLabels: {
            open: pt("departures.status.open"),
            sold_out: pt("departures.status.sold_out"),
            cancelled: pt("departures.status.cancelled"),
          },
        }}
      />
    </div>
  );
}
