import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { ProveedorListClient } from "@/components/admin/proveedores/ProveedorListClient";
import { deleteProveedor } from "@/app/actions/admin/proveedores";
import type { Provider } from "@/types";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
};

export default async function ProveedoresPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { q } = await searchParams;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const t = await getTranslations("admin.proveedores");
  const adminClient = createAdminClient();

  let query = adminClient
    .from("providers")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (q && q.trim().length > 0) {
    const term = `%${q.trim()}%`;
    query = query.or(`name.ilike.${term},contact_name.ilike.${term},contact_email.ilike.${term}`);
  }

  const { data: providers, error } = await query.returns<Provider[]>();
  const migrationMissing = error?.code === "42P01" || error?.code === "PGRST205";

  if (error && !migrationMissing) {
    throw new Error(error.message);
  }

  return (
    <ProveedorListClient
      data={providers ?? []}
      searchValue={q ?? ""}
      migrationMissing={migrationMissing}
      basePath={`/${locale}/admin/proveedores`}
      deleteAction={deleteProveedor}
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
        columnName: t("columnName"),
        columnContact: t("columnContact"),
        columnPhone: t("columnPhone"),
        columnCommission: t("columnCommission"),
        columnActive: t("columnActive"),
        columnActions: t("columnActions"),
        yes: t("yes"),
        no: t("no"),
      }}
    />
  );
}
