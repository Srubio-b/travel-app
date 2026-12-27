import { ViewTransition } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PackageCard } from "@/components/catalog/PackageCard";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { isUnsplashUrl, PhotoCreditBadge } from "@/components/shared/PhotoCreditBadge";
import { RevealOnScroll } from "@/components/shared/RevealOnScroll";
import { ShareButton } from "@/components/shared/ShareButton";
import { SchemaScript } from "@/components/shared/SchemaScript";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCalendar,
  IconCheck,
  IconChevronRight,
  IconClock,
  IconMapPin,
  IconSparkles,
} from "@/components/shared/Icons";
import { Link } from "@/lib/i18n/navigation";
import { createPublicClient } from "@/lib/supabase/public";
import { getDestinationBySlug, getGuideBySlug, listGuides } from "@/lib/supabase/queries";
import { FALLBACK_IMAGES } from "@/lib/config/images";
import { AGENCY_NAME, SITE_URL } from "@/lib/config/site";
import { routing } from "@/lib/i18n/routing";
import {
  estimateReadingTimeMin,
  extractTocItems,
  parseGuideContent,
  parseInlineSegments,
} from "@/lib/utils/guide-content";

export const revalidate = 300;

type GuideDetailPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

function renderInlineText(text: string) {
  return parseInlineSegments(text).map((segment, i) =>
    segment.type === "strong" ? (
      <strong key={i} className="font-semibold text-fg">
        {segment.text}
      </strong>
    ) : (
      <span key={i}>{segment.text}</span>
    ),
  );
}

function formatUpdatedDate(dateStr: string, locale: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-CO", {
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export async function generateMetadata({ params }: GuideDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = createPublicClient();
  const guide = await getGuideBySlug(supabase, slug);

  if (!guide) return {};

  const url = `${SITE_URL}/${locale}/guias/${slug}`;
  const title = guide.metaTitle || guide.title;
  const description = guide.metaDescription || guide.excerpt;

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, `${SITE_URL}/${l}/guias/${slug}`]),
      ),
    },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      images: guide.coverImageUrl ? [{ url: guide.coverImageUrl }] : undefined,
    },
  };
}

export default async function GuideDetailPage({ params }: GuideDetailPageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = createPublicClient();
  const [t, tNav, tPkg, guide, allGuides] = await Promise.all([
    getTranslations("guides"),
    getTranslations("nav"),
    getTranslations("package"),
    getGuideBySlug(supabase, slug),
    listGuides(supabase, { limit: 4 }),
  ]);

  if (!guide) notFound();

  const destinationDetail = guide.destination
    ? await getDestinationBySlug(supabase, guide.destination.slug).catch(() => null)
    : null;
  const relatedPackages = destinationDetail?.packages.slice(0, 3) ?? [];
  const otherGuides = allGuides.filter((item) => item.slug !== guide.slug).slice(0, 2);

  const canonicalUrl = `${SITE_URL}/${locale}/guias/${slug}`;
  const blocks = parseGuideContent(guide.content);
  const toc = extractTocItems(blocks);
  const readingMinutes = estimateReadingTimeMin(guide.content);
  const updatedDateLabel = formatUpdatedDate(guide.updatedAt, locale);

  const sectionIndexById = new Map(toc.map((item, idx) => [item.id, idx + 1]));

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.excerpt,
    image: guide.coverImageUrl ? [guide.coverImageUrl] : undefined,
    datePublished: guide.publishedAt ?? guide.updatedAt,
    dateModified: guide.updatedAt,
    author: { "@type": "Organization", name: AGENCY_NAME },
    publisher: { "@type": "Organization", name: AGENCY_NAME, url: SITE_URL },
    mainEntityOfPage: canonicalUrl,
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: tNav("home"), item: `${SITE_URL}/${locale}` },
      { "@type": "ListItem", position: 2, name: t("title"), item: `${SITE_URL}/${locale}/guias` },
      { "@type": "ListItem", position: 3, name: guide.title, item: canonicalUrl },
    ],
  };

  return (
    <PublicLayout transitionKey={slug}>
      <SchemaScript schema={articleSchema} />
      <SchemaScript schema={breadcrumbSchema} />

      <PageEntrance>
        <article className="container-page py-10 sm:py-16">
          <div className="mx-auto max-w-6xl">
            {/* Editorial top header */}
            <div className="max-w-4xl">
              <nav
                data-enter="kicker"
                aria-label="Breadcrumb"
                className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted sm:text-sm"
              >
                <Link
                  href="/"
                  transitionTypes={["nav-back"]}
                  className="transition-colors hover:text-primary"
                >
                  {tNav("home")}
                </Link>
                <IconChevronRight className="h-3.5 w-3.5 text-border" />
                <Link
                  href="/guias"
                  transitionTypes={["nav-back"]}
                  className="transition-colors hover:text-primary"
                >
                  {t("title")}
                </Link>
                <IconChevronRight className="h-3.5 w-3.5 text-border" />
                <span className="truncate text-fg">{guide.title}</span>
              </nav>

              <header className="space-y-4">
                <div
                  data-enter="kicker"
                  className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-muted"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-subtle px-3 py-1 font-semibold text-primary">
                    <IconClock className="h-3.5 w-3.5" />
                    {t("readingTime", { minutes: readingMinutes })}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1">
                    <IconCalendar className="h-3.5 w-3.5 text-muted" />
                    {t("updatedLabel", { date: updatedDateLabel })}
                  </span>
                  {guide.destination && (
                    <Link
                      href={`/destinos/${guide.destination.slug}`}
                      transitionTypes={["nav-forward"]}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      <IconMapPin className="h-3.5 w-3.5 text-accent" />
                      {guide.destination.name}, {guide.destination.country}
                    </Link>
                  )}
                </div>

                <div className="flex flex-wrap items-start justify-between gap-4">
                  <h1
                    data-enter="title"
                    className="font-display text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-fg text-balance sm:text-5xl"
                  >
                    {guide.title}
                  </h1>
                  <div data-enter="item" className="shrink-0">
                    <ShareButton
                      title={guide.title}
                      text={guide.excerpt}
                      url={canonicalUrl}
                      labels={{ share: tPkg("share"), copied: tPkg("copiedLink") }}
                    />
                  </div>
                </div>

                <p
                  data-enter="subtitle"
                  className="max-w-3xl font-serif text-xl italic leading-relaxed text-fg/80 sm:text-2xl"
                >
                  {guide.excerpt}
                </p>
              </header>
            </div>

            {/* Hero cover photography */}
            {guide.coverImageUrl && (
              <div data-enter="media-card" className="mt-8 sm:mt-10">
                <ViewTransition name={`guide-hero-${guide.slug}`} share="morph" default="none">
                  <div className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-border bg-surface-subtle shadow-lg sm:aspect-[21/9]">
                    <Image
                      src={guide.coverImageUrl}
                      alt={guide.title}
                      fill
                      priority
                      sizes="(max-width: 1280px) 100vw, 1152px"
                      className="object-cover"
                    />
                    {isUnsplashUrl(guide.coverImageUrl) && <PhotoCreditBadge source="Unsplash" />}
                  </div>
                </ViewTransition>
              </div>
            )}

            {/* 2-column magazine layout */}
            <div className="mt-12 grid gap-12 lg:grid-cols-12">
              {/* Main editorial column */}
              <div data-enter="item" className="space-y-6 lg:col-span-8">
                {/* Mobile ToC */}
                {toc.length >= 2 && (
                  <nav
                    aria-label={t("tocTitle")}
                    className="rounded-2xl border border-border bg-surface p-5 lg:hidden"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                      {t("tocTitle")}
                    </p>
                    <ol className="mt-3 space-y-2 text-sm">
                      {toc.map((item, idx) => (
                        <li key={item.id}>
                          <a
                            href={`#${item.id}`}
                            className="flex items-baseline gap-2.5 text-fg/80 transition-colors hover:text-primary"
                          >
                            <span className="font-serif text-xs italic text-primary">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span>{item.text}</span>
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                )}

                {blocks.map((block, index) => {
                  if (block.type === "heading" && block.level === 2) {
                    const sectionNum = sectionIndexById.get(block.id);
                    return (
                      <h2
                        key={block.id}
                        id={block.id}
                        className="flex scroll-mt-28 items-baseline gap-3 border-b border-border/75 pb-2.5 pt-6 font-display text-2xl font-bold leading-snug tracking-tight text-fg sm:text-[1.75rem]"
                      >
                        {sectionNum ? (
                          <span className="shrink-0 font-serif text-lg italic text-primary">
                            {String(sectionNum).padStart(2, "0")}
                          </span>
                        ) : null}
                        <span>{block.text}</span>
                      </h2>
                    );
                  }

                  if (block.type === "heading" && block.level === 3) {
                    return (
                      <h3
                        key={block.id}
                        id={block.id}
                        className="scroll-mt-28 pt-2 font-display text-lg font-semibold leading-snug text-fg sm:text-xl"
                      >
                        {block.text}
                      </h3>
                    );
                  }

                  if (block.type === "list") {
                    return (
                      <ul
                        key={index}
                        className="space-y-3 rounded-2xl border border-border/75 bg-surface p-5 shadow-xs sm:p-6"
                      >
                        {block.items.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-3 text-base leading-relaxed text-fg/85"
                          >
                            <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
                              <IconCheck className="h-3.5 w-3.5" />
                            </span>
                            <span>{renderInlineText(item)}</span>
                          </li>
                        ))}
                      </ul>
                    );
                  }

                  if (block.type === "callout") {
                    return (
                      <aside
                        key={index}
                        className="rounded-2xl border border-accent/35 bg-accent-subtle/60 p-5 sm:p-6"
                      >
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-accent-foreground">
                          <IconSparkles className="h-3.5 w-3.5 text-accent" />
                          <span>{t("advisorTipLabel")}</span>
                        </p>
                        <p className="mt-2.5 text-base leading-relaxed text-fg/90">
                          {renderInlineText(block.text)}
                        </p>
                      </aside>
                    );
                  }

                  return (
                    <p
                      key={index}
                      className="text-base leading-[1.82] text-fg/85 sm:text-[1.0625rem]"
                    >
                      {renderInlineText(block.text)}
                    </p>
                  );
                })}

                {/* Oceanic dark conversion banner */}
                <div className="relative mt-10 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#071f24] via-[#0e4a4e] to-[#07191d] p-7 text-white shadow-xl sm:p-9">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(217,155,70,0.2),transparent_68%)]"
                  />
                  <div className="relative z-10 space-y-4">
                    <h2 className="font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
                      {t("ctaTitle")}
                    </h2>
                    <p className="max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                      {t("ctaBody")}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <WhatsAppButton
                        variant="inverted"
                        tracking={{
                          source: "guide_detail",
                          locale,
                          destinationSlug: guide.destination?.slug,
                        }}
                      />
                      <Link
                        href="/guias"
                        transitionTypes={["nav-back"]}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-white/50 hover:bg-white/20"
                      >
                        <IconArrowLeft className="h-4 w-4" />
                        <span>{t("backToGuides")}</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky right sidebar */}
              <aside className="lg:col-span-4">
                <div data-enter="aside" className="space-y-6 lg:sticky lg:top-28">
                  {toc.length >= 2 && (
                    <nav
                      aria-label={t("tocTitle")}
                      className="hidden rounded-2xl border border-border bg-surface p-6 shadow-xs lg:block"
                    >
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                        {t("tocTitle")}
                      </p>
                      <ol className="mt-4 space-y-3 text-sm">
                        {toc.map((item, idx) => (
                          <li key={item.id}>
                            <a
                              href={`#${item.id}`}
                              className="group flex items-baseline gap-3 text-fg/80 transition-colors hover:text-primary"
                            >
                              <span className="shrink-0 font-serif text-xs italic text-primary/80 transition-colors group-hover:text-primary">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <span className="leading-snug">{item.text}</span>
                            </a>
                          </li>
                        ))}
                      </ol>
                    </nav>
                  )}

                  {destinationDetail && (
                    <Link
                      href={`/destinos/${destinationDetail.slug}`}
                      transitionTypes={["nav-forward"]}
                      className="group block overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-all duration-300 hover:border-primary/45 hover:shadow-lg"
                    >
                      <div className="relative aspect-[16/9] overflow-hidden bg-surface-subtle">
                        <Image
                          src={
                            destinationDetail.imageUrl ??
                            destinationDetail.heroImageUrl ??
                            FALLBACK_IMAGES.card
                          }
                          alt={destinationDetail.name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 360px"
                          className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#061316]/75 via-transparent to-transparent" />
                        <span className="absolute bottom-3 left-4 font-serif text-sm italic text-amber-200">
                          {destinationDetail.region
                            ? `${destinationDetail.region}, ${destinationDetail.country}`
                            : destinationDetail.country}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 p-5">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-lg font-bold text-fg transition-colors group-hover:text-primary">
                            {destinationDetail.name}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-primary">
                            {t("exploreDestination")}
                          </p>
                        </div>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                          <IconArrowRight className="h-4 w-4" />
                        </span>
                      </div>
                    </Link>
                  )}

                  <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
                    <h3 className="font-display text-lg font-bold text-fg">
                      {t("sidebarCtaTitle")}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {t("sidebarCtaBody")}
                    </p>
                    <div className="mt-4">
                      <WhatsAppButton
                        variant="primary"
                        fullWidth
                        tracking={{
                          source: "guide_sidebar",
                          locale,
                          destinationSlug: guide.destination?.slug,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </aside>
            </div>

            {/* Related packages */}
            {relatedPackages.length > 0 && (
              <div className="mt-16 border-t border-border pt-12">
                <h2 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">
                  {t("relatedPackagesTitle")}
                </h2>
                <RevealOnScroll
                  variant="clip"
                  className="mt-7 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
                >
                  {relatedPackages.map((pkg) => (
                    <PackageCard key={pkg.slug} pkg={pkg} />
                  ))}
                </RevealOnScroll>
              </div>
            )}

            {/* More guides strip */}
            {otherGuides.length > 0 && (
              <div className="mt-16 border-t border-border pt-12">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-fg sm:text-3xl">
                    {t("moreGuidesTitle")}
                  </h2>
                  <Link
                    href="/guias"
                    transitionTypes={["nav-back"]}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary-deep"
                  >
                    <span>{t("backToGuides")}</span>
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <RevealOnScroll className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {otherGuides.map((other) => (
                    <Link
                      key={other.id}
                      href={`/guias/${other.slug}`}
                      transitionTypes={["nav-forward"]}
                      className="group grid overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-all duration-300 hover:border-primary/45 hover:shadow-lg sm:grid-cols-12"
                    >
                      <div className="relative aspect-[16/10] bg-surface-subtle sm:col-span-5 sm:aspect-auto sm:min-h-[168px]">
                        <Image
                          src={other.coverImageUrl ?? FALLBACK_IMAGES.card}
                          alt={other.title}
                          fill
                          sizes="(max-width: 640px) 100vw, 240px"
                          className="object-cover transition-transform duration-500 ease-out-expo group-hover:scale-105"
                        />
                      </div>
                      <div className="flex flex-col justify-between p-5 sm:col-span-7">
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
                            <IconClock className="h-3.5 w-3.5 text-primary" />
                            {t("readingTime", { minutes: other.readingTimeMin })}
                          </span>
                          <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-fg transition-colors group-hover:text-primary">
                            {other.title}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted sm:text-sm">
                            {other.excerpt}
                          </p>
                        </div>
                        <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                          <span>{t("readGuide")}</span>
                          <IconArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </RevealOnScroll>
              </div>
            )}
          </div>
        </article>
      </PageEntrance>
    </PublicLayout>
  );
}
