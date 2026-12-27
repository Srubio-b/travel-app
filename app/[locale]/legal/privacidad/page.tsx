import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { Link } from "@/lib/i18n/navigation";
import { IconArrowLeft } from "@/components/shared/Icons";
import {
  AGENCY_EMAIL,
  AGENCY_NAME,
  AGENCY_PHONE_DISPLAY,
  AGENCY_RNT,
  SITE_URL,
} from "@/lib/config/site";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 86400;

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });

  return {
    title: t("privacyTitle"),
    description: t("privacyMetaDescription"),
    alternates: {
      canonical: `${SITE_URL}/${locale}/legal/privacidad`,
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, `${SITE_URL}/${l}/legal/privacidad`]),
      ),
    },
  };
}

export default async function PrivacyPolicyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");
  const isEn = locale === "en";

  return (
    <PublicLayout transitionKey="legal-privacidad">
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
                {t("privacyTitle")}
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
                      1. Data Controller &amp; Legal Framework
                    </h2>
                    <p>
                      {AGENCY_NAME} acts as data controller in accordance with Colombian Law 1581 of
                      2012, Decree 1377 of 2013, and related personal data protection regulations.
                    </p>
                  </section>
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      2. Personal Information Collected
                    </h2>
                    <p>
                      When creating an account or requesting travel quotes via WhatsApp, we may
                      collect your full name, email address, phone number, and travel preferences
                      solely to prepare itineraries, coordinate bookings with authorized tourism
                      providers, and display your trip history.
                    </p>
                  </section>
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      3. Data Subject Rights (ARCO)
                    </h2>
                    <p>
                      You may access, update, rectify, or request deletion of your personal data at
                      any time by writing to{" "}
                      <a
                        href={`mailto:${AGENCY_EMAIL}`}
                        className="font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-deep"
                      >
                        {AGENCY_EMAIL}
                      </a>{" "}
                      or contacting our advisors at {AGENCY_PHONE_DISPLAY}.
                    </p>
                  </section>
                </div>
              ) : (
                <div className="prose-content space-y-6 text-base leading-relaxed text-fg/85">
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      1. Responsable del Tratamiento y Marco Legal
                    </h2>
                    <p>
                      {AGENCY_NAME}, en cumplimiento de la Ley Estatutaria 1581 de 2012 y el Decreto
                      1377 de 2013 de la República de Colombia, informa los lineamientos bajo los
                      cuales recolecta, almacena y protege los datos personales suministrados por
                      sus visitantes y clientes.
                    </p>
                  </section>
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      2. Datos Recolectados y Finalidad
                    </h2>
                    <p>
                      Al registrarse en la plataforma o solicitar cotizaciones por WhatsApp,
                      podremos solicitar nombre completo, correo electrónico, número telefónico y
                      preferencias de viaje. Estos datos se usan exclusivamente para elaborar
                      cotizaciones, gestionar reservas ante operadores y proveedores turísticos
                      autorizados, y mantener su historial de viajes en la cuenta.
                    </p>
                  </section>
                  <section className="space-y-2">
                    <h2 className="font-display text-xl font-semibold text-fg">
                      3. Derechos del Titular (ARCO) y Canales de Atención
                    </h2>
                    <p>
                      Como titular de sus datos personales, usted tiene derecho a conocer,
                      actualizar, rectificar y suprimir su información, así como a revocar la
                      autorización otorgada, escribiendo a{" "}
                      <a
                        href={`mailto:${AGENCY_EMAIL}`}
                        className="font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-deep"
                      >
                        {AGENCY_EMAIL}
                      </a>{" "}
                      o a nuestra línea de atención {AGENCY_PHONE_DISPLAY}.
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
