import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { createReserva } from "@/app/actions/admin/reservas";
import { ReservaFormFields } from "@/components/admin/reservas/ReservaFormFields";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function CrearReservaPage({ params }: Props) {
  const { locale } = await params;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const [t, ft] = await Promise.all([
    getTranslations("admin.reservas"),
    getTranslations("admin.reservas.form"),
  ]);

  const adminClient = createAdminClient();
  const { data: packages } = await adminClient
    .from("travel_packages")
    .select("id, title, price")
    .is("deleted_at", null)
    .order("title", { ascending: true });

  return (
    <ReservaFormFields
      action={createReserva}
      title={t("create")}
      backHref={`/${locale}/admin/reservas`}
      packages={packages ?? []}
      mode="create"
      labels={{
        package: ft("package"),
        selectPackage: ft("selectPackage"),
        clientName: ft("clientName"),
        clientEmail: ft("clientEmail"),
        clientPhone: ft("clientPhone"),
        clientDocument: ft("clientDocument"),
        travelersCount: ft("travelersCount"),
        travelDate: ft("travelDate"),
        totalCop: ft("totalCop"),
        depositCop: ft("depositCop"),
        status: ft("status"),
        internalNotes: ft("internalNotes"),
        save: ft("save"),
        cancel: ft("cancel"),
        statusOptions: {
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
