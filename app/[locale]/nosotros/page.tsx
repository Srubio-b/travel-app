import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EditorialPageHeader } from "@/components/shared/EditorialPageHeader";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { SchemaScript } from "@/components/shared/SchemaScript";
import { ContactInquiryForm } from "@/components/about/ContactInquiryForm";
import {
  IconFacebook,
  IconInstagram,
  IconMail,
  IconMapPin,
  IconTikTok,
} from "@/components/shared/Icons";
import {
  AGENCY_EMAIL,
  AGENCY_LOCATION_LABEL,
  AGENCY_NAME,
  AGENCY_PHONE_DISPLAY,
  AGENCY_RNT,
  FACEBOOK_URL,
  GOOGLE_MAPS_EMBED_URL,
  GOOGLE_REVIEWS_URL,
  INSTAGRAM_URL,
  SITE_URL,
  TIKTOK_URL,
  WHATSAPP_NUMBER,
} from "@/lib/config/site";
import { EDITORIAL_PHOTOS } from "@/lib/config/editorial-photos";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 3600;

type NosotrosPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: NosotrosPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const url = `${SITE_URL}/${locale}/nosotros`;

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: url,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `${SITE_URL}/${l}/nosotros`])),
    },
    openGraph: {
      title: t("metaTitle"),
      description: t("metaDescription"),
      url,
      type: "website",
    },
  };
}

export default async function NosotrosPage({ params }: NosotrosPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, tNav, tFooter] = await Promise.all([
    getTranslations("about"),
    getTranslations("nav"),
    getTranslations("footer"),
  ]);

  const safeLocale: "es" | "en" = locale === "en" ? "en" : "es";
  const phoneHref = WHATSAPP_NUMBER ? `tel:+${WHATSAPP_NUMBER}` : null;

  const pillars = [
    { title: t("pillar1Title"), body: t("pillar1Body") },
    { title: t("pillar2Title"), body: t("pillar2Body") },
    { title: t("pillar3Title"), body: t("pillar3Body") },
  ];

  const socialLinks = [
    { network: "Instagram", href: INSTAGRAM_URL, Icon: IconInstagram },
    { network: "Facebook", href: FACEBOOK_URL, Icon: IconFacebook },
    { network: "TikTok", href: TIKTOK_URL, Icon: IconTikTok },
  ].filter((item) => Boolean(item.href));

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: tNav("home"), item: `${SITE_URL}/${locale}` },
      {
        "@type": "ListItem",
        position: 2,
        name: t("title"),
        item: `${SITE_URL}/${locale}/nosotros`,
      },
    ],
  };

  return (
    <PublicLayout transparentHeader transitionKey="nosotros">
      <SchemaScript schema={breadcrumbSchema} />

      <PageEntrance>
        <EditorialPageHeader
          standalone={false}
          title={t("title")}
          subtitle={t("subtitle")}
          backgroundImageSrc={EDITORIAL_PHOTOS.aboutHeader.url}
          photoCredit={{
            author: EDITORIAL_PHOTOS.aboutHeader.author,
            source: EDITORIAL_PHOTOS.aboutHeader.source,
          }}
        />

        {/* Purpose & verified agency details */}
        <section className="container-page py-16 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div data-enter="item" className="space-y-5 lg:col-span-7">
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl">
                {t("purposeTitle")}
              </h2>
              <p className="text-lg font-medium leading-relaxed text-fg sm:text-xl">
                {t("purposeLead")}
              </p>
              <p className="prose-content text-base leading-relaxed text-muted">
                {t("purposeBody1")}
              </p>
              <p className="prose-content text-base leading-relaxed text-muted">
                {t("purposeBody2")}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#contacto"
                  className="inline-flex items-center rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
                >
                  {t("goToContactCta")}
                </a>
                <WhatsAppButton variant="outline" tracking={{ source: "about_purpose", locale }} />
              </div>
            </div>

            <div data-enter="aside" className="lg:col-span-5">
              <h3 className="font-display text-lg font-semibold text-fg">
                {t("companyInfoTitle")}
              </h3>
              <dl className="mt-5 divide-y divide-border border-y border-border text-sm">
                <div className="grid grid-cols-[140px_1fr] gap-4 py-4">
                  <dt className="text-muted">{t("companyNameLabel")}</dt>
                  <dd className="font-semibold text-fg">{AGENCY_NAME}</dd>
                </div>
                <div className="grid grid-cols-[140px_1fr] gap-4 py-4">
                  <dt className="text-muted">{t("rntLabel")}</dt>
                  <dd className="font-mono font-semibold text-fg">{AGENCY_RNT}</dd>
                </div>
                <div className="grid grid-cols-[140px_1fr] gap-4 py-4">
                  <dt className="text-muted">{t("categoryLabel")}</dt>
                  <dd className="font-medium text-fg">{t("categoryValue")}</dd>
                </div>
                <div className="grid grid-cols-[140px_1fr] gap-4 py-4">
                  <dt className="text-muted">{t("locationLabel")}</dt>
                  <dd className="font-medium text-fg">{AGENCY_LOCATION_LABEL}</dd>
                </div>
                <div className="grid grid-cols-[140px_1fr] gap-4 py-4">
                  <dt className="text-muted">{t("phoneLabel")}</dt>
                  <dd>
                    {phoneHref ? (
                      <a
                        href={phoneHref}
                        className="font-mono font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {AGENCY_PHONE_DISPLAY}
                      </a>
                    ) : (
                      <span className="font-mono font-medium text-fg">{AGENCY_PHONE_DISPLAY}</span>
                    )}
                  </dd>
                </div>
                <div className="grid grid-cols-[140px_1fr] gap-4 py-4">
                  <dt className="text-muted">{t("emailLabel")}</dt>
                  <dd className="min-w-0">
                    <a
                      href={`mailto:${AGENCY_EMAIL}`}
                      className="break-all font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {AGENCY_EMAIL}
                    </a>
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-10 md:grid-cols-3">
            {pillars.map((pillar) => (
              <div key={pillar.title} className="border-t border-border pt-6">
                <h3 className="font-display text-lg font-semibold text-fg">{pillar.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{pillar.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Office location & embedded Google Map */}
        <section
          id="ubicacion"
          className="scroll-mt-24 border-y border-border/60 bg-surface-subtle/50 py-16 sm:py-24"
        >
          <div className="container-page grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-5 lg:col-span-5">
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl">
                {t("officeTitle")}
              </h2>
              <p className="text-base font-medium leading-relaxed text-fg sm:text-lg">
                {t("officeSubtitle")}
              </p>
              <p className="text-sm leading-relaxed text-muted sm:text-base">{t("officeBody")}</p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {GOOGLE_REVIEWS_URL && (
                  <a
                    href={GOOGLE_REVIEWS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    <IconMapPin className="h-4 w-4 text-primary" />
                    <span>{t("openGoogleMaps")}</span>
                  </a>
                )}
              </div>

              {socialLinks.length > 0 && (
                <div
                  className="flex flex-wrap items-center gap-2.5 pt-2"
                  aria-label={tFooter("followUs")}
                >
                  {socialLinks.map(({ network, href, Icon }) => (
                    <a
                      key={network}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={tFooter("socialAria", { network })}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-muted transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Icon className="h-4 w-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-surface lg:col-span-7">
              <iframe
                src={GOOGLE_MAPS_EMBED_URL}
                title={t("mapTitle")}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="block h-[340px] w-full border-0 sm:h-[420px]"
              />
            </div>
          </div>
        </section>

        {/* Contact & callback inquiry form */}
        <section id="contacto" className="container-page scroll-mt-24 py-16 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-5 lg:col-span-5">
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl">
                {t("contactTitle")}
              </h2>
              <p className="text-base leading-relaxed text-muted sm:text-lg">
                {t("contactSubtitle")}
              </p>

              <div className="space-y-4 border-t border-border pt-6">
                <h3 className="font-display text-base font-semibold text-fg">
                  {t("directChannelsTitle")}
                </h3>
                <p className="text-sm leading-relaxed text-muted">{t("directChannelsBody")}</p>
                <div className="pt-1">
                  <WhatsAppButton
                    variant="primary"
                    tracking={{ source: "about_contact", locale }}
                  />
                </div>
                <div className="flex flex-col gap-2 pt-2 text-sm">
                  {phoneHref && (
                    <a
                      href={phoneHref}
                      className="inline-flex w-fit items-center gap-2 text-muted transition-colors hover:text-primary"
                    >
                      <span className="font-medium text-fg">{t("callUsLabel")}:</span>
                      <span className="font-mono">{AGENCY_PHONE_DISPLAY}</span>
                    </a>
                  )}
                  <a
                    href={`mailto:${AGENCY_EMAIL}`}
                    className="inline-flex w-fit items-center gap-2 text-muted transition-colors hover:text-primary"
                  >
                    <IconMail className="h-4 w-4 shrink-0" />
                    <span>{AGENCY_EMAIL}</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactInquiryForm
                locale={safeLocale}
                labels={{
                  nameLabel: t("form.nameLabel"),
                  namePlaceholder: t("form.namePlaceholder"),
                  phoneLabel: t("form.phoneLabel"),
                  phonePlaceholder: t("form.phonePlaceholder"),
                  emailLabel: t("form.emailLabel"),
                  emailPlaceholder: t("form.emailPlaceholder"),
                  channelLabel: t("form.channelLabel"),
                  channelWhatsapp: t("form.channelWhatsapp"),
                  channelPhone: t("form.channelPhone"),
                  channelEmail: t("form.channelEmail"),
                  interestLabel: t("form.interestLabel"),
                  interestPlaceholder: t("form.interestPlaceholder"),
                  messageLabel: t("form.messageLabel"),
                  messagePlaceholder: t("form.messagePlaceholder"),
                  submit: t("form.submit"),
                  submitting: t("form.submitting"),
                  successTitle: t("form.successTitle"),
                  successBody: t("form.successBody"),
                  openWhatsappNow: t("form.openWhatsappNow"),
                  sendAnother: t("form.sendAnother"),
                  errorGeneric: t("form.errorGeneric"),
                  errorValidation: t("form.errorValidation"),
                }}
              />
            </div>
          </div>
        </section>
      </PageEntrance>
    </PublicLayout>
  );
}
