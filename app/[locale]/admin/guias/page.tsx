import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { GuiaListClient, type AdminGuiaRow } from "@/components/admin/guias/GuiaListClient";
import { deleteGuia, togglePublishGuia } from "@/app/actions/admin/guias";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
};

type RawGuiaRow = {
  id: string;
  title: string;
  reading_time_min: number;
  published_at: string | null;
  destinations: { name: string } | null;
};

export default async function GuiasAdminPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { q } = await searchParams;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const t = await getTranslations("admin.guias");
  const adminClient = createAdminClient();

  let query = adminClient
    .from("travel_guides")
    .select("id, title, reading_time_min, published_at, destinations ( name )")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (q && q.trim().length > 0) {
    const term = `%${q.trim()}%`;
    query = query.or(`title.ilike.${term},excerpt.ilike.${term}`);
  }

  const { data, error } = await query.returns<RawGuiaRow[]>();
  const migrationMissing = error?.code === "42P01" || error?.code === "PGRST205";

  if (error && !migrationMissing) {
    throw new Error(error.message);
  }

  const rows: AdminGuiaRow[] = (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    reading_time_min: row.reading_time_min,
    published_at: row.published_at,
    destinationName: row.destinations?.name ?? null,
  }));

  return (
    <GuiaListClient
      data={rows}
      searchValue={q ?? ""}
      migrationMissing={migrationMissing}
      basePath={`/${locale}/admin/guias`}
      deleteAction={deleteGuia}
      togglePublishAction={togglePublishGuia}
      labels={{
        title: t("title"),
        create: t("create"),
        search: t("search"),
        edit: t("edit"),
        delete: t("delete"),
        noResults: t("noResults"),
        migrationNotice: t("migrationNotice"),
        confirmDeleteTitle: t("confirmDeleteTitle"),
        confirmDeleteMessage: t("confirmDeleteMessage"),
        confirmLabel: t("confirmLabel"),
        cancelLabel: t("cancelLabel"),
        columnTitle: t("columnTitle"),
        columnDestination: t("columnDestination"),
        columnReadingTime: t("columnReadingTime"),
        columnStatus: t("columnStatus"),
        columnActions: t("columnActions"),
        badgePublished: t("badgePublished"),
        badgeDraft: t("badgeDraft"),
        publish: t("publish"),
        unpublish: t("unpublish"),
      }}
    />
  );
}
