import { ViewTransition } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EditorialPageHeader } from "@/components/shared/EditorialPageHeader";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { isUnsplashUrl, PhotoCreditBadge } from "@/components/shared/PhotoCreditBadge";
import { RevealOnScroll } from "@/components/shared/RevealOnScroll";
import { TiltCard } from "@/components/shared/TiltCard";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { IconArrowRight, IconClock, IconCompass, IconMapPin } from "@/components/shared/Icons";
import { Link } from "@/lib/i18n/navigation";
import { createPublicClient } from "@/lib/supabase/public";
import { listGuides } from "@/lib/supabase/queries";
import { FALLBACK_IMAGES } from "@/lib/config/images";
import { EDITORIAL_PHOTOS } from "@/lib/config/editorial-photos";
import { SITE_URL } from "@/lib/config/site";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 300;

type GuiasPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: GuiasPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "guides" });
  const url = `${SITE_URL}/${locale}/guias`;

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: url,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `${SITE_URL}/${l}/guias`])),
    },
    openGraph: {
      title: t("metaTitle"),
      description: t("metaDescription"),
      url,
      type: "website",
    },
  };
}

export default async function GuiasPage({ params }: GuiasPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = createPublicClient();
  const [t, guides] = await Promise.all([getTranslations("guides"), listGuides(supabase)]);

  return (
    <PublicLayout transparentHeader transitionKey="guias">
      <PageEntrance>
        <EditorialPageHeader
          standalone={false}
          eyebrow="Bitácora · L&A Viajes"
          title={t("title")}
          subtitle={t("subtitle")}
          backgroundImageSrc={EDITORIAL_PHOTOS.guidesHeader.url}
          photoCredit={{
            author: EDITORIAL_PHOTOS.guidesHeader.author,
            source: EDITORIAL_PHOTOS.guidesHeader.source,
          }}
        />

        <section className="container-page py-12 sm:py-16">
          {guides.length === 0 ? (
            <div
              data-enter="item"
              className="mt-4 rounded-3xl border border-border bg-surface px-6 py-16 text-center shadow-sm"
            >
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                <IconCompass className="h-6 w-6" />
              </span>
              <h2 className="mt-4 font-display text-2xl font-bold text-fg">{t("emptyTitle")}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                {t("emptyBody")}
              </p>
              <div className="mt-6">
                <WhatsAppButton variant="primary" tracking={{ source: "guides_empty", locale }} />
              </div>
            </div>
          ) : (
            <RevealOnScroll
              variant="clip"
              className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
            >
              {guides.map((guide) => {
                const coverSrc = guide.coverImageUrl ?? FALLBACK_IMAGES.card;
                return (
                  <TiltCard key={guide.id} className="h-full rounded-2xl">
                    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-all duration-300 hover:border-primary/45 hover:shadow-xl">
                      <Link
                        href={`/guias/${guide.slug}`}
                        transitionTypes={["nav-forward"]}
                        className="relative block aspect-[16/10] overflow-hidden bg-surface-subtle"
                      >
                        <ViewTransition
                          name={`guide-hero-${guide.slug}`}
                          share="morph"
                          default="none"
                        >
                          <div className="absolute inset-0">
                            <Image
                              src={coverSrc}
                              alt={guide.title}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              loading="lazy"
                              className="object-cover transition-transform duration-700 ease-out-expo group-hover:scale-105"
                            />
                          </div>
                        </ViewTransition>
                        {isUnsplashUrl(guide.coverImageUrl) && (
                          <PhotoCreditBadge
                            source="Unsplash"
                            className="!bottom-2.5 !right-2.5 text-[9.5px]"
                          />
                        )}
                      </Link>

                      <div className="flex flex-1 flex-col p-6">
                        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted">
                          <span className="inline-flex items-center gap-1">
                            <IconClock className="h-3.5 w-3.5 text-primary" />
                            {t("readingTime", { minutes: guide.readingTimeMin })}
                          </span>
                          {guide.destination && (
                            <span className="inline-flex items-center gap-1 font-serif text-sm italic text-primary">
                              <IconMapPin className="h-3.5 w-3.5 text-accent" />
                              {guide.destination.name}
                            </span>
                          )}
                        </div>

                        <h2 className="mt-3 font-display text-xl font-semibold leading-snug tracking-tight text-fg">
                          <Link
                            href={`/guias/${guide.slug}`}
                            transitionTypes={["nav-forward"]}
                            className="transition-colors group-hover:text-primary"
                          >
                            {guide.title}
                          </Link>
                        </h2>

                        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">
                          {guide.excerpt}
                        </p>

                        <div className="mt-auto pt-5">
                          <Link
                            href={`/guias/${guide.slug}`}
                            transitionTypes={["nav-forward"]}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary-deep"
                          >
                            <span>{t("readGuide")}</span>
                            <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  </TiltCard>
                );
              })}
            </RevealOnScroll>
          )}
        </section>
      </PageEntrance>
    </PublicLayout>
  );
}
