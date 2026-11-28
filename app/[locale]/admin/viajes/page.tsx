import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { ViajeListClient, type AdminTripRow } from "@/components/admin/viajes/ViajeListClient";
import { deleteViaje } from "@/app/actions/admin/viajes";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
};

type RawTripRow = {
  id: string;
  trip_start: string;
  trip_end: string | null;
  status: string;
  profiles: { full_name: string; email: string } | null;
  travel_packages: { title: string } | null;
};

export default async function ViajesPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { q } = await searchParams;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const t = await getTranslations("admin.viajes");
  const adminClient = createAdminClient();

  const { data, error } = await adminClient
    .from("client_trips")
    .select(
      `
      id, trip_start, trip_end, status,
      profiles ( full_name, email ),
      travel_packages ( title )
    `,
    )
    .is("deleted_at", null)
    .order("trip_start", { ascending: false })
    .returns<RawTripRow[]>();

  if (error) {
    throw new Error(error.message);
  }

  const term = q?.trim().toLowerCase() ?? "";
  const rows: AdminTripRow[] = (data ?? [])
    .map((row) => ({
      id: row.id,
      trip_start: row.trip_start,
      trip_end: row.trip_end,
      status: row.status,
      clientName: row.profiles?.full_name ?? "—",
      clientEmail: row.profiles?.email ?? "",
      packageTitle: row.travel_packages?.title ?? "—",
    }))
    .filter((row) => {
      if (!term) return true;
      return (
        row.clientName.toLowerCase().includes(term) ||
        row.clientEmail.toLowerCase().includes(term) ||
        row.packageTitle.toLowerCase().includes(term)
      );
    });

  return (
    <ViajeListClient
      data={rows}
      searchValue={q ?? ""}
      basePath={`/${locale}/admin/viajes`}
      deleteAction={deleteViaje}
      labels={{
        title: t("title"),
        create: t("create"),
        search: t("search"),
        edit: t("edit"),
        delete: t("delete"),
        noResults: t("noResults"),
        confirmDeleteTitle: t("confirmDeleteTitle"),
        confirmDeleteMessage: t("confirmDeleteMessage"),
        confirmLabel: t("confirmLabel"),
        cancelLabel: t("cancelLabel"),
        columnClient: t("columnClient"),
        columnPackage: t("columnPackage"),
        columnDates: t("columnDates"),
        columnStatus: t("columnStatus"),
        columnActions: t("columnActions"),
        statusLabels: {
          upcoming: t("status.upcoming"),
          confirmed: t("status.confirmed"),
          completed: t("status.completed"),
          cancelled: t("status.cancelled"),
        },
      }}
    />
  );
}
