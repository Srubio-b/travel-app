import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { createGuia, uploadGuiaImage } from "@/app/actions/admin/guias";
import { GuiaFormFields } from "@/components/admin/guias/GuiaFormFields";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function CrearGuiaPage({ params }: Props) {
  const { locale } = await params;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const ft = await getTranslations("admin.guias.form");
  const gt = await getTranslations("admin.guias");
  const adminClient = createAdminClient();

  const { data: destinations } = await adminClient
    .from("destinations")
    .select("id, name")
    .is("deleted_at", null)
    .eq("is_active", true)
    .order("name", { ascending: true });

  return (
    <GuiaFormFields
      action={createGuia}
      uploadAction={uploadGuiaImage}
      destinations={destinations ?? []}
      backHref={`/${locale}/admin/guias`}
      labels={{
        title: gt("create"),
        backLabel: gt("title"),
        formTitle: ft("title"),
        slug: ft("slug"),
        slugHelper: ft("slugHelper"),
        excerpt: ft("excerpt"),
        content: ft("content"),
        contentHelper: ft("contentHelper"),
        coverImage: ft("coverImage"),
        destination: ft("destination"),
        destinationNone: ft("destinationNone"),
        readingTime: ft("readingTime"),
        isActive: ft("isActive"),
        publishNow: ft("publishNow"),
        metaTitle: ft("metaTitle"),
        metaDescription: ft("metaDescription"),
        save: ft("save"),
        cancel: ft("cancel"),
        upload: ft("upload"),
        change: ft("change"),
        remove: ft("remove"),
        uploading: ft("uploading"),
        preview: ft("preview"),
      }}
    />
  );
}
