import { getTranslations } from "next-intl/server";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { Link } from "@/lib/i18n/navigation";
import { IconArrowRight, IconCompass } from "@/components/shared/Icons";

/**
 * Locale-aware 404 with the site's shared layout.
 */
export default async function NotFound() {
  const [t, tCatalog] = await Promise.all([
    getTranslations("notFound"),
    getTranslations("catalog"),
  ]);

  return (
    <PublicLayout transitionKey="not-found">
      <PageEntrance>
        <section className="container-page flex flex-col items-center justify-center px-6 py-24 text-center sm:py-32">
          <span
            data-enter="kicker"
            className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-subtle text-primary"
          >
            <IconCompass className="h-8 w-8" />
          </span>
          <p
            data-enter="kicker"
            className="mt-6 font-display text-sm font-bold tracking-widest text-primary"
          >
            404
          </p>
          <h1
            data-enter="title"
            className="mt-2 font-display text-4xl font-bold leading-tight tracking-tight text-fg sm:text-5xl"
          >
            {t("title")}
          </h1>
          <p data-enter="subtitle" className="mt-4 max-w-md text-base leading-relaxed text-muted">
            {t("body")}
          </p>
          <div data-enter="item" className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              transitionTypes={["nav-back"]}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
            >
              <span>{t("cta")}</span>
            </Link>
            <Link
              href="/paquetes"
              transitionTypes={["nav-forward"]}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-6 py-3 text-sm font-semibold text-fg transition-colors hover:border-primary/50 hover:text-primary"
            >
              <span>{tCatalog("title")}</span>
              <IconArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </PageEntrance>
    </PublicLayout>
  );
}
