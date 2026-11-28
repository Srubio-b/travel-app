import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import { updateGuia, uploadGuiaImage } from "@/app/actions/admin/guias";
import { GuiaFormFields } from "@/components/admin/guias/GuiaFormFields";
import type { TravelGuide } from "@/types";

type Props = {
  params: Promise<{ locale: string; id: string }>;
};

export default async function EditarGuiaPage({ params }: Props) {
  const { locale, id } = await params;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const ft = await getTranslations("admin.guias.form");
  const gt = await getTranslations("admin.guias");
  const adminClient = createAdminClient();

  const [{ data: guide, error }, { data: destinations }] = await Promise.all([
    adminClient
      .from("travel_guides")
      .select("*")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle<TravelGuide>(),
    adminClient
      .from("destinations")
      .select("id, name")
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  if (error || !guide) {
    notFound();
  }

  return (
    <GuiaFormFields
      action={updateGuia}
      uploadAction={uploadGuiaImage}
      destinations={destinations ?? []}
      initialData={guide}
      backHref={`/${locale}/admin/guias`}
      labels={{
        title: gt("edit"),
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
        save: ft("saveChanges"),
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
