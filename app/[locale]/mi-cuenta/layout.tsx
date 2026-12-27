import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireAuth } from "@/lib/auth/utils";
import { getTranslations } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PageEntrance } from "@/components/shared/PageEntrance";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function MiCuentaLayout({ children, params }: Props) {
  const { locale } = await params;
  const supabase = await createClient();

  await requireAuth(supabase, locale);

  const t = await getTranslations("profile");

  return (
    <PublicLayout transitionKey="mi-cuenta">
      <PageEntrance>
        <section className="container-page py-12 sm:py-16">
          <div className="mx-auto max-w-4xl">
            <header className="mb-8 border-b border-border pb-5">
              <h1
                data-enter="title"
                className="font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl"
              >
                {t("title")}
              </h1>
            </header>
            <div data-enter="item">{children}</div>
          </div>
        </section>
      </PageEntrance>
    </PublicLayout>
  );
}
