import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { updateProveedor } from "@/app/actions/admin/proveedores";
import { ProveedorFormFields } from "@/components/admin/proveedores/ProveedorFormFields";
import type { Provider } from "@/types";

type Props = {
  params: Promise<{ locale: string; id: string }>;
};

export default async function EditarProveedorPage({ params }: Props) {
  const { locale, id } = await params;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const ft = await getTranslations("admin.proveedores.form");
  const pt = await getTranslations("admin.proveedores");

  const adminClient = createAdminClient();
  const { data: provider, error } = await adminClient
    .from("providers")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle<Provider>();

  if (error || !provider) {
    notFound();
  }

  return (
    <ProveedorFormFields
      action={updateProveedor}
      initialData={provider}
      backHref={`/${locale}/admin/proveedores`}
      labels={{
        title: pt("edit"),
        backLabel: `← ${pt("title")}`,
        name: ft("name"),
        contactName: ft("contactName"),
        contactEmail: ft("contactEmail"),
        contactPhone: ft("contactPhone"),
        websiteUrl: ft("websiteUrl"),
        commissionPct: ft("commissionPct"),
        notes: ft("notes"),
        isActive: ft("isActive"),
        save: ft("saveChanges"),
        cancel: ft("cancel"),
      }}
    />
  );
}
