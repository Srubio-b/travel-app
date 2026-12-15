import { ViewTransition } from "react";
import { getTranslations } from "next-intl/server";
import type { PackageCardData } from "@/lib/supabase/queries";
import { PackageCard } from "@/components/catalog/PackageCard";
import { RevealOnScroll } from "@/components/shared/RevealOnScroll";
import { WhatsAppButton } from "@/components/shared/WhatsAppButton";
import { IconCompass } from "@/components/shared/Icons";

type PackageGridProps = {
  packages: PackageCardData[];
};

export async function PackageGrid({ packages }: PackageGridProps) {
  const t = await getTranslations("catalog");

  if (packages.length === 0) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-border bg-surface px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-subtle text-primary">
          <IconCompass className="h-7 w-7" />
        </span>
        <h3 className="mt-5 font-display text-xl font-semibold text-fg">{t("emptyTitle")}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("emptyBody")}</p>
        <div className="mt-6">
          <WhatsAppButton variant="primary" label={t("customTripCta")} />
        </div>
      </div>
    );
  }

  return (
    <RevealOnScroll
      variant="clip"
      refreshKey={packages.map((pkg) => pkg.slug).join(",")}
      className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3"
    >
      {packages.map((pkg) => (
        <ViewTransition key={pkg.slug} update="morph" default="none">
          <div className="h-full">
            <PackageCard pkg={pkg} />
          </div>
        </ViewTransition>
      ))}
    </RevealOnScroll>
  );
}
