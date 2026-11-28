import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { createProveedor } from "@/app/actions/admin/proveedores";
import { ProveedorFormFields } from "@/components/admin/proveedores/ProveedorFormFields";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function CrearProveedorPage({ params }: Props) {
  const { locale } = await params;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const ft = await getTranslations("admin.proveedores.form");
  const pt = await getTranslations("admin.proveedores");

  return (
    <ProveedorFormFields
      action={createProveedor}
      backHref={`/${locale}/admin/proveedores`}
      labels={{
        title: pt("create"),
        backLabel: `← ${pt("title")}`,
        name: ft("name"),
        contactName: ft("contactName"),
        contactEmail: ft("contactEmail"),
        contactPhone: ft("contactPhone"),
        websiteUrl: ft("websiteUrl"),
        commissionPct: ft("commissionPct"),
        notes: ft("notes"),
        isActive: ft("isActive"),
        save: ft("save"),
        cancel: ft("cancel"),
      }}
    />
  );
}
