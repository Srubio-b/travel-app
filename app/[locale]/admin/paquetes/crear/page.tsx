import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { createPaquete, uploadPaqueteImage } from "@/app/actions/admin/paquetes";
import { PaqueteFormFields } from "@/components/admin/paquetes/PaqueteFormFields";
import { PACKAGE_EXPERIENCE_TAGS } from "@/lib/config/tags";

/* ──────────────────────────────────────────────
 * Types
 * ────────────────────────────────────────────── */

type Props = {
  params: Promise<{ locale: string }>;
};

/* ──────────────────────────────────────────────
 * Page
 * ────────────────────────────────────────────── */

export default async function CrearPaquetePage({ params }: Props) {
  const { locale } = await params;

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

  // Fetch active destinations & providers
  const [{ data: destinations }, { data: providers }] = await Promise.all([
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
  ]);

  return (
    <PaqueteFormFields
      action={createPaquete}
      uploadAction={uploadPaqueteImage}
      destinations={destinations ?? []}
      providers={providers ?? []}
      backHref={`/${locale}/admin/paquetes`}
      labels={{
        title: pt("create"),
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
        save: ft("save"),
        cancel: ft("cancel"),
        upload: ft("upload"),
        change: ft("change"),
        remove: ft("remove"),
        uploading: ft("uploading"),
      }}
    />
  );
}
