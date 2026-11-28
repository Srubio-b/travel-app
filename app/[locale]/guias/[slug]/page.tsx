import { ViewTransition } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PackageCard } from "@/components/catalog/PackageCard";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { RevealOnScroll } from "@/components/shared/RevealOnScroll";
import { ShareButton } from "@/components/shared/ShareButton";
import { SchemaScript } from "@/components/shared/SchemaScript";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { IconArrowLeft, IconChevronRight, IconClock, IconMapPin } from "@/components/shared/Icons";
import { Link } from "@/lib/i18n/navigation";
import { createPublicClient } from "@/lib/supabase/public";
import { getDestinationBySlug, getGuideBySlug } from "@/lib/supabase/queries";
import { AGENCY_NAME, SITE_URL } from "@/lib/config/site";
import { routing } from "@/lib/i18n/routing";

export const revalidate = 300;

type GuideDetailPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

type ContentBlock =
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "paragraph"; text: string };

function parseArticleBlocks(raw: string): ContentBlock[] {
  const sections = raw
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);

  return sections.map((section) => {
    if (section.startsWith("## ")) {
      return { type: "heading", text: section.replace(/^##\s+/, "").trim() };
    }

    const lines = section.split("\n").map((l) => l.trim());
    if (lines.every((l) => l.startsWith("- ") || l.startsWith("* "))) {
      return {
        type: "list",
        items: lines.map((l) => l.replace(/^[-*]\s+/, "").trim()).filter(Boolean),
      };
    }

    return { type: "paragraph", text: section };
  });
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
  const [t, tNav, tPkg, guide] = await Promise.all([
    getTranslations("guides"),
    getTranslations("nav"),
    getTranslations("package"),
    getGuideBySlug(supabase, slug),
  ]);

  if (!guide) notFound();

  const destinationDetail = guide.destination
    ? await getDestinationBySlug(supabase, guide.destination.slug).catch(() => null)
    : null;
  const relatedPackages = destinationDetail?.packages.slice(0, 3) ?? [];

  const canonicalUrl = `${SITE_URL}/${locale}/guias/${slug}`;
  const blocks = parseArticleBlocks(guide.content);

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
          <div className="mx-auto max-w-3xl">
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
                className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-subtle px-3 py-1 font-semibold text-primary">
                  <IconClock className="h-3.5 w-3.5" />
                  {t("readingTime", { minutes: guide.readingTimeMin })}
                </span>
                {guide.destination && (
                  <Link
                    href={`/destinos/${guide.destination.slug}`}
                    transitionTypes={["nav-forward"]}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    <IconMapPin className="h-3.5 w-3.5 text-primary" />
                    {guide.destination.name}, {guide.destination.country}
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4">
                <h1
                  data-enter="title"
                  className="font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-5xl"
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
                className="font-serif text-xl italic leading-relaxed text-fg/80"
              >
                {guide.excerpt}
              </p>
            </header>

            {guide.coverImageUrl && (
              <div data-enter="media-card">
                <ViewTransition name={`guide-hero-${guide.slug}`} share="morph" default="none">
                  <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-3xl border border-border bg-surface-subtle shadow-lg">
                    <Image
                      src={guide.coverImageUrl}
                      alt={guide.title}
                      fill
                      priority
                      sizes="(max-width: 768px) 100vw, 768px"
                      className="object-cover"
                    />
                  </div>
                </ViewTransition>
              </div>
            )}

            <div
              data-enter="item"
              className="mt-10 space-y-6 text-base leading-relaxed text-fg/90 sm:text-lg"
            >
              {blocks.map((block, index) => {
                if (block.type === "heading") {
                  return (
                    <h2
                      key={index}
                      className="pt-4 font-display text-2xl font-bold tracking-tight text-fg"
                    >
                      {block.text}
                    </h2>
                  );
                }
                if (block.type === "list") {
                  return (
                    <ul key={index} className="list-disc space-y-2 pl-6 text-fg/85">
                      {block.items.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  );
                }
                return <p key={index}>{block.text}</p>;
              })}
            </div>

            <div className="mt-12 rounded-3xl border border-primary/25 bg-primary-subtle/50 p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-fg">{t("ctaTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{t("ctaBody")}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <WhatsAppButton
                  variant="primary"
                  tracking={{
                    source: "guide_detail",
                    locale,
                    destinationSlug: guide.destination?.slug,
                  }}
                />
                <Link
                  href="/guias"
                  transitionTypes={["nav-back"]}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-fg transition-colors hover:border-primary/50 hover:text-primary"
                >
                  <IconArrowLeft className="h-4 w-4" />
                  <span>{t("backToGuides")}</span>
                </Link>
              </div>
            </div>
          </div>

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
        </article>
      </PageEntrance>
    </PublicLayout>
  );
}
