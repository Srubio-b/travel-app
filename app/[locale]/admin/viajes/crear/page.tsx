import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { createViaje } from "@/app/actions/admin/viajes";
import { ViajeFormFields } from "@/components/admin/viajes/ViajeFormFields";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function CrearViajePage({ params }: Props) {
  const { locale } = await params;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const ft = await getTranslations("admin.viajes.form");
  const vt = await getTranslations("admin.viajes");

  const adminClient = createAdminClient();
  const [{ data: clients }, { data: packages }] = await Promise.all([
    adminClient
      .from("profiles")
      .select("id, full_name, email")
      .is("deleted_at", null)
      .order("full_name", { ascending: true }),
    adminClient
      .from("travel_packages")
      .select("id, title")
      .is("deleted_at", null)
      .order("title", { ascending: true }),
  ]);

  return (
    <ViajeFormFields
      action={createViaje}
      clients={clients ?? []}
      packages={packages ?? []}
      backHref={`/${locale}/admin/viajes`}
      labels={{
        title: vt("create"),
        backLabel: `← ${vt("title")}`,
        client: ft("client"),
        selectClient: ft("selectClient"),
        package: ft("package"),
        selectPackage: ft("selectPackage"),
        bookingDate: ft("bookingDate"),
        tripStart: ft("tripStart"),
        tripEnd: ft("tripEnd"),
        status: ft("status"),
        statusUpcoming: vt("status.upcoming"),
        statusCompleted: vt("status.completed"),
        statusCancelled: vt("status.cancelled"),
        notes: ft("notes"),
        save: ft("save"),
        cancel: ft("cancel"),
      }}
    />
  );
}
