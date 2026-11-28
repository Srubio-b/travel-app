import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { SITE_URL } from "@/lib/config/site";
import { cancelReserva } from "@/app/actions/admin/reservas";
import {
  ReservaListClient,
  type AdminBookingRow,
} from "@/components/admin/reservas/ReservaListClient";
import type { BookingStatus } from "@/types";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
};

type RawBookingRow = {
  id: string;
  booking_code: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  total_cop: number;
  deposit_cop: number;
  amount_paid_cop: number;
  status: BookingStatus;
  travel_packages: { title: string } | null;
};

export default async function AdminReservasPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { q } = await searchParams;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const t = await getTranslations("admin.reservas");
  const adminClient = createAdminClient();

  const { data, error } = await adminClient
    .from("bookings")
    .select(
      `
      id, booking_code, client_name, client_email, client_phone,
      total_cop, deposit_cop, amount_paid_cop, status,
      travel_packages ( title )
    `,
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .returns<RawBookingRow[]>();

  const migrationMissing = error?.code === "42P01" || error?.code === "PGRST205";
  if (error && !migrationMissing) {
    throw new Error(error.message);
  }

  const term = q?.trim().toLowerCase() ?? "";
  const rows: AdminBookingRow[] = (data ?? [])
    .map((row) => ({
      id: row.id,
      booking_code: row.booking_code,
      client_name: row.client_name,
      client_email: row.client_email,
      client_phone: row.client_phone,
      package_title: row.travel_packages?.title ?? "—",
      total_cop: row.total_cop,
      deposit_cop: row.deposit_cop,
      amount_paid_cop: row.amount_paid_cop,
      status: row.status,
    }))
    .filter((row) => {
      if (!term) return true;
      return (
        row.booking_code.toLowerCase().includes(term) ||
        row.client_name.toLowerCase().includes(term) ||
        row.client_email.toLowerCase().includes(term) ||
        row.client_phone.toLowerCase().includes(term) ||
        row.package_title.toLowerCase().includes(term)
      );
    });

  return (
    <ReservaListClient
      data={rows}
      searchValue={q ?? ""}
      locale={locale}
      siteUrl={SITE_URL}
      basePath={`/${locale}/admin/reservas`}
      migrationMissing={migrationMissing}
      migrationNotice={t("migrationNotice")}
      cancelAction={cancelReserva}
      labels={{
        title: t("title"),
        create: t("create"),
        edit: t("edit"),
        delete: t("delete"),
        confirmDeleteTitle: t("confirmDeleteTitle"),
        confirmDeleteMessage: t("confirmDeleteMessage"),
        confirmLabel: t("confirmLabel"),
        cancelLabel: t("cancelLabel"),
        search: t("search"),
        noResults: t("noResults"),
        columnCode: t("columnCode"),
        columnClient: t("columnClient"),
        columnPackage: t("columnPackage"),
        columnTotal: t("columnTotal"),
        columnPaid: t("columnPaid"),
        columnStatus: t("columnStatus"),
        columnActions: t("columnActions"),
        copyLink: t("copyLink"),
        copiedLink: t("copiedLink"),
        sendWhatsApp: t("sendWhatsApp"),
        statusLabels: {
          pending_deposit: t("status.pending_deposit"),
          deposit_paid: t("status.deposit_paid"),
          paid_in_full: t("status.paid_in_full"),
          cancelled: t("status.cancelled"),
          refunded: t("status.refunded"),
        },
      }}
    />
  );
}
