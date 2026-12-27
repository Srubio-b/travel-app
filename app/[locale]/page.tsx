import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EditorialHero } from "@/components/home/EditorialHero";
import { EditorialMarquee } from "@/components/home/EditorialMarquee";
import { RetreatStackShowcase } from "@/components/home/RetreatStackShowcase";
import { InteractiveGlobeShowcase } from "@/components/home/InteractiveGlobeShowcase";
import { FaqAccordion } from "@/components/home/FaqAccordion";
import { PackageCard } from "@/components/catalog/PackageCard";
import { DestinationCardLink } from "@/components/destinations/DestinationCardLink";
import { MagneticButton } from "@/components/shared/MagneticButton";
import { SchemaScript } from "@/components/shared/SchemaScript";
import { IconCheck, IconStar } from "@/components/shared/Icons";
import { createPublicClient } from "@/lib/supabase/public";
import {
  listDestinations,
  listPackages,
  type DestinationCardData,
  type PackageCardData,
} from "@/lib/supabase/queries";
import { Link } from "@/lib/i18n/navigation";
import { AGENCY_PHONE_DISPLAY, AGENCY_RNT, GOOGLE_REVIEWS_URL, SITE_URL } from "@/lib/config/site";
import { routing } from "@/lib/i18n/routing";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export const revalidate = 300;

type HomePageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const title = t("metaTitle");
  const description = t("metaDescription");

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `${SITE_URL}/${l}`])),
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/${locale}`,
      type: "website",
    },
  };
}

async function getHomeData(supabase: SupabaseClient<Database>): Promise<{
  packages: PackageCardData[];
  destinations: DestinationCardData[];
}> {
  const [packages, destinations] = await Promise.all([
    listPackages(supabase, { limit: 6 }).catch(() => [] as PackageCardData[]),
    listDestinations(supabase).catch(() => [] as DestinationCardData[]),
  ]);
  return { packages, destinations };
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = createPublicClient();
  const [t, tCatalog, tDestinations, { packages, destinations }] = await Promise.all([
    getTranslations("home"),
    getTranslations("catalog"),
    getTranslations("destinations"),
    getHomeData(supabase),
  ]);

  const stackPackages = packages.slice(0, 4);
  const extraPackages = packages.slice(4);
  const marqueeItems =
    destinations.length > 0
      ? destinations.map((d) => ({ label: d.name, country: d.country }))
      : t("marqueeFallbackItems")
          .split("|")
          .map((label) => ({ label }));

  const steps = [
    {
      title: t("step1Title"),
      body: t("step1Body"),
    },
    {
      title: t("step2Title"),
      body: t("step2Body"),
    },
    {
      title: t("step3Title"),
      body: t("step3Body"),
    },
  ];

  const promisePillars = [t("promisePillar1"), t("promisePillar2"), t("promisePillar3")];

  const trustCards = [
    { title: t("trustCards.card1Title"), body: t("trustCards.card1Body") },
    { title: t("trustCards.card2Title"), body: t("trustCards.card2Body") },
    { title: t("trustCards.card3Title"), body: t("trustCards.card3Body") },
  ];

  const faqItems = [
    { question: t("faqItems.q1"), answer: t("faqItems.a1") },
    { question: t("faqItems.q2"), answer: t("faqItems.a2") },
    { question: t("faqItems.q3"), answer: t("faqItems.a3") },
    { question: t("faqItems.q4"), answer: t("faqItems.a4") },
    { question: t("faqItems.q5"), answer: t("faqItems.a5") },
  ];

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <PublicLayout transparentHeader transitionKey="home">
      <SchemaScript schema={faqSchema} />
      {/* ───── 1. Immersive Hero + Interactive Trip Finder ───── */}
      <EditorialHero
        metaFacts={[AGENCY_RNT, "Bello, Antioquia", AGENCY_PHONE_DISPLAY]}
        title={t("heroTitle")}
        subtitle={t("heroSubtitle")}
        destinations={destinations.map((d) => ({
          slug: d.slug,
          name: d.name,
          country: d.country,
        }))}
        searchLabels={{
          scopeLabel: t("searchScopeLabel"),
          allLabel: tCatalog("filterAll"),
          nationalLabel: tCatalog("filterNational"),
          internationalLabel: tCatalog("filterInternational"),
          destinationLabel: t("searchDestinationLabel"),
          allDestinationsLabel: t("searchAllDestinations"),
          submitLabel: t("searchCta"),
        }}
        quickPicksLabel={t("quickPicksLabel")}
      />

      {/* ───── 1B. Editorial Marquee Ticker ───── */}
      <EditorialMarquee items={marqueeItems} />

      {/* ───── 2. Featured Packages Showcase ───── */}
      {packages.length > 0 && (
        <section id="retreats" className="container-page py-20 sm:py-28">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-5xl">
                {t("featuredTitle")}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
                {t("featuredSubtitle")}
              </p>
            </div>
            <Link
              href="/paquetes"
              transitionTypes={["nav-forward"]}
              className="shrink-0 text-sm font-semibold text-primary underline-offset-4 transition-colors hover:text-primary-deep hover:underline"
            >
              {t("viewAllPackages")}
            </Link>
          </div>

          <RetreatStackShowcase
            packages={stackPackages.map((pkg) => ({
              id: pkg.id,
              slug: pkg.slug,
              title: pkg.title,
              price: pkg.price,
              durationLabel: tCatalog("days", { count: pkg.durationDays }),
              isNational: pkg.isNational,
              includesFlights: pkg.includesFlights,
              primaryImage: pkg.primaryImage,
              destinations: pkg.destinations,
            }))}
            labels={{
              featuredLabel: t("featuredLabel"),
              badgeNational: tCatalog("badgeNational"),
              badgeInternational: tCatalog("badgeInternational"),
              flightsIncluded: tCatalog("flightsIncluded"),
              fromPrice: t("fromPrice"),
              explorePlan: tCatalog("explorePlan"),
            }}
          />

          {extraPackages.length > 0 && (
            <div
              className={`mt-10 grid grid-cols-1 gap-7 ${
                extraPackages.length <= 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {extraPackages.map((pkg) => (
                <PackageCard key={pkg.id} pkg={pkg} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ───── 2B. Interactive 3D WebGL Globe Atlas ───── */}
      <InteractiveGlobeShowcase
        destinations={destinations.map((d) => ({
          slug: d.slug,
          name: d.name,
          country: d.country,
          region: d.region,
          description: d.description,
          imageUrl: d.imageUrl,
        }))}
        labels={{
          title: t("globeTitle"),
          subtitle: t("globeSubtitle"),
          dragHint: t("globeDragHint"),
          exploreCta: t("globeExploreCta"),
          packagesAvailable: t("globePackagesAvailable"),
        }}
      />

      {/* ───── 3. Destinations Bento Showcase ───── */}
      {destinations.length > 0 && (
        <section className="border-y border-border/60 bg-surface-subtle/60 py-20 sm:py-28">
          <div className="container-page">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl">
                  {t("destinationsTitle")}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
                  {t("destinationsSubtitle")}
                </p>
              </div>
              <Link
                href="/destinos"
                transitionTypes={["nav-forward"]}
                className="shrink-0 text-sm font-semibold text-primary underline-offset-4 transition-colors hover:text-primary-deep hover:underline"
              >
                {t("viewAllDestinations")}
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
              {destinations.slice(0, 6).map((dest, index) => {
                const isLead = index === 0;
                const colSpan = isLead
                  ? "md:col-span-2 lg:col-span-6"
                  : index < 3
                    ? "lg:col-span-3"
                    : "lg:col-span-4";

                return (
                  <div key={dest.slug} className={colSpan}>
                    <DestinationCardLink
                      href={`/destinos/${dest.slug}`}
                      transitionSlug={dest.slug}
                      name={dest.name}
                      regionLine={`${dest.region ? `${dest.region}, ` : ""}${dest.country}`}
                      description={dest.description}
                      imageSrc={dest.imageUrl}
                      featured={isLead}
                      exploreLabel={tDestinations("exploreDestination")}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ───── 4. How Planning Works ───── */}
      <section className="container-page py-20 sm:py-28">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl">
            {t("howTitle")}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">{t("howSubtitle")}</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          {steps.map((step) => (
            <div key={step.title} className="border-t border-border pt-6">
              <h3 className="font-display text-xl font-semibold text-fg">{step.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── 5. Agency Promise & Direct WhatsApp Conversion ───── */}
      <section className="container-page pb-20 sm:pb-28">
        <div className="overflow-hidden rounded-3xl bg-[#071619] px-6 py-12 text-white sm:px-12 sm:py-16 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                {t("promiseTitle")}
              </h2>
              <p className="max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
                {t("promiseBody")}
              </p>
              <div className="pt-2">
                <MagneticButton>
                  <WhatsAppButton
                    variant="inverted"
                    label={t("promiseCta")}
                    tracking={{ source: "home_promise", locale }}
                  />
                </MagneticButton>
              </div>
            </div>

            <div className="divide-y divide-white/15 lg:col-span-5">
              {promisePillars.map((pillar) => (
                <div key={pillar} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
                  <IconCheck className="mt-1 h-4 w-4 shrink-0 text-amber-200" />
                  <p className="text-sm font-medium leading-relaxed text-white/90">{pillar}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───── 6. Trust & Traveler Styles ───── */}
      <section className="border-t border-border/60 bg-surface-subtle/50 py-20 sm:py-24">
        <div className="container-page">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl">
                {t("trustTitle")}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
                {t("trustSubtitle")}
              </p>
            </div>
            {GOOGLE_REVIEWS_URL && (
              <a
                href={GOOGLE_REVIEWS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-fg transition-colors hover:border-primary/50 hover:text-primary"
              >
                <IconStar className="h-4 w-4 text-accent" />
                <span>{t("googleReviewsCta")}</span>
              </a>
            )}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
            {trustCards.map((card) => (
              <article key={card.title} className="border-t border-border pt-6">
                <h3 className="font-display text-lg font-semibold text-fg">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{card.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ───── 7. Interactive FAQ + FAQPage Schema ───── */}
      <section className="container-page py-20 sm:py-24">
        <div className="max-w-3xl">
          <div className="mb-10">
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl">
              {t("faqTitle")}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
              {t("faqSubtitle")}
            </p>
          </div>
          <FaqAccordion items={faqItems} />
        </div>
      </section>
    </PublicLayout>
  );
}
