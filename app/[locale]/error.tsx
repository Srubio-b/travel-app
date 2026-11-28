"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/navigation";
import { buildWhatsAppUrl } from "@/lib/config/site";
import { IconCompass, IconWhatsApp } from "@/components/shared/Icons";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("error");
  const tCommon = useTranslations("common");

  useEffect(() => {
    console.error("[LocaleError]", error);
  }, [error]);

  const whatsappHref = buildWhatsAppUrl(tCommon("whatsappDefaultMessage"));

  return (
    <main className="flex min-h-[75dvh] items-center justify-center bg-bg px-6 py-20">
      <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-border bg-surface p-8 text-center sm:p-10">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-subtle text-primary">
          <IconCompass className="h-7 w-7" />
        </span>

        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-fg">
          {t("title")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{t("body")}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
          >
            {t("retry")}
          </button>
          <Link
            href="/"
            className="rounded-xl border border-border bg-bg px-6 py-3 text-sm font-semibold text-fg transition-colors hover:border-primary/50 hover:text-primary"
          >
            {t("backHome")}
          </Link>
        </div>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"
        >
          <IconWhatsApp className="h-4 w-4" />
          <span>{tCommon("whatsappCta")}</span>
        </a>
      </div>
    </main>
  );
}
