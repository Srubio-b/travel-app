import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { Link } from "@/lib/i18n/navigation";
import { IconArrowLeft } from "@/components/shared/Icons";
import { AGENCY_NAME, AGENCY_PHONE_DISPLAY, AGENCY_RNT, SITE_URL } from "@/lib/config/site";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 86400;

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });

  return {
    title: t("termsTitle"),
    description: t("termsMetaDescription"),
    alternates: {
      canonical: `${SITE_URL}/${locale}/legal/terminos`,
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, `${SITE_URL}/${l}/legal/terminos`]),
      ),
    },
  };
}

export default async function TermsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  const isEn = locale === "en";

  return (
    <PublicLayout transitionKey="legal-terminos">
      <PageEntrance>
        <article className="container-page py-12 sm:py-16">
          <div className="mx-auto max-w-3xl space-y-8">
            <Link
              href="/"
              transitionTypes={["nav-back"]}
              data-enter="kicker"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary"
            >
              <IconArrowLeft className="h-3.5 w-3.5" />
              <span>{t("backToHome")}</span>
            </Link>

            <header className="space-y-3 border-b border-border pb-6">
              <h1
                data-enter="title"
                className="font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl"
              >
                {t("termsTitle")}
              </h1>
              <p
                data-enter="subtitle"
                className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted"
              >
                <span>{AGENCY_NAME}</span>
                <span className="font-mono text-xs">{AGENCY_RNT}</span>
              </p>
            </header>

            <div data-enter="item">
              {isEn ? (
                <div className="prose-content space-y-6 text-base leading-relaxed text-fg/85">
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      1. Tourism Intermediation Role
                    </h2>
                    <p>
                      {AGENCY_NAME} operates as a travel agency intermediary connecting travelers
                      with certified airlines, hotels, tour operators, and ground providers. Final
                      service delivery is subject to each provider&apos;s operational terms and
                      schedules.
                    </p>
                  </section>
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      2. Reference Pricing &amp; Availability
                    </h2>
                    <p>
                      Rates displayed in Colombian pesos (COP) on the website are referential and
                      subject to seat/hotel availability, travel season, and supplier fare
                      confirmation via our WhatsApp advisors ({AGENCY_PHONE_DISPLAY}).
                    </p>
                  </section>
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      3. Protection Against Child Sexual Exploitation (ESCNNA)
                    </h2>
                    <p>
                      In compliance with Colombian Law 679 of 2001 and Law 1336 of 2009,{" "}
                      {AGENCY_NAME} warns travelers that the sexual exploitation and abuse of minors
                      in Colombia are criminally and administratively sanctioned.
                    </p>
                  </section>
                </div>
              ) : (
                <div className="prose-content space-y-6 text-base leading-relaxed text-fg/85">
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      1. Rol de Intermediación Turística
                    </h2>
                    <p>
                      {AGENCY_NAME} actúa como agencia intermediaria entre los viajeros y los
                      distintos operadores mayoristas, hoteles, aerolíneas y prestadores de
                      servicios turísticos debidamente habilitados. Las condiciones específicas de
                      prestación, cambios y penalidades se rigen por las políticas vigentes de cada
                      proveedor al momento de la confirmación.
                    </p>
                  </section>
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      2. Tarifas Referenciales y Disponibilidad
                    </h2>
                    <p>
                      Los precios publicados en pesos colombianos (COP) son tarifas de referencia
                      sujetas a disponibilidad aérea y hotelera, temporada de viaje y confirmación
                      final con nuestros asesores vía WhatsApp ({AGENCY_PHONE_DISPLAY}) antes de
                      realizar cualquier pago o separación.
                    </p>
                  </section>
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      3. Prevención de la ESCNNA (Ley 679 de 2001 y Ley 1336 de 2009)
                    </h2>
                    <p>
                      En desarrollo de lo dispuesto en la Ley 679 de 2001 y la Ley 1336 de 2009,{" "}
                      {AGENCY_NAME} rechaza la explotación, el abuso y la violencia sexual contra
                      niños, niñas y adolescentes, e informa al turista que estas conductas son
                      sancionadas penal y administrativamente conforme a las leyes vigentes en
                      Colombia.
                    </p>
                  </section>
                </div>
              )}
            </div>
          </div>
        </article>
      </PageEntrance>
    </PublicLayout>
  );
}
