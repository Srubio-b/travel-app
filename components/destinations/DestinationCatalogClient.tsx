"use client";

import { ViewTransition, startTransition, useState } from "react";
import { DestinationCardLink } from "@/components/destinations/DestinationCardLink";

export type DestinationCatalogItem = {
  slug: string;
  name: string;
  country: string;
  region: string | null;
  isNational: boolean;
  description: string | null;
  imageUrl: string | null;
  packageCount: number;
  packagesLabel?: string;
};

type DestinationCatalogClientProps = {
  destinations: DestinationCatalogItem[];
  labels: {
    filterAll: string;
    filterNational: string;
    filterInternational: string;
    badgeNational: string;
    badgeInternational: string;
    exploreDestination: string;
    emptyFiltered: string;
  };
};

type ScopeFilter = "all" | "national" | "international";

export function DestinationCatalogClient({ destinations, labels }: DestinationCatalogClientProps) {
  const [scope, setScope] = useState<ScopeFilter>("all");

  const nationalCount = destinations.filter((d) => d.isNational).length;
  const internationalCount = destinations.filter((d) => !d.isNational).length;

  const filtered = destinations.filter((d) => {
    if (scope === "national") return d.isNational;
    if (scope === "international") return !d.isNational;
    return true;
  });

  const tabs: { value: ScopeFilter; label: string }[] = [
    { value: "all", label: labels.filterAll.replace("{count}", String(destinations.length)) },
    { value: "national", label: labels.filterNational.replace("{count}", String(nationalCount)) },
    {
      value: "international",
      label: labels.filterInternational.replace("{count}", String(internationalCount)),
    },
  ];

  return (
    <div className="space-y-8">
      <div
        role="tablist"
        aria-label="Filter destinations"
        className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border/80 bg-surface/95 p-1.5 shadow-lg backdrop-blur-md"
      >
        {tabs.map((tab) => {
          const active = scope === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => startTransition(() => setScope(tab.value))}
              className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-all sm:text-sm ${
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted hover:bg-surface-subtle hover:text-fg"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-border bg-surface px-6 py-14 text-center text-sm text-muted">
          {labels.emptyFiltered}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
          {filtered.map((dest, index) => {
            const isLead = index === 0;
            const colSpan = isLead
              ? "md:col-span-2 lg:col-span-6"
              : index < 3
                ? "lg:col-span-3"
                : "lg:col-span-4";

            return (
              <ViewTransition key={dest.slug} update="morph" default="none">
                <div className={colSpan}>
                  <DestinationCardLink
                    href={`/destinos/${dest.slug}`}
                    transitionSlug={dest.slug}
                    name={dest.name}
                    regionLine={`${dest.region ? `${dest.region}, ` : ""}${dest.country}`}
                    description={dest.description}
                    imageSrc={dest.imageUrl}
                    featured={isLead}
                    exploreLabel={labels.exploreDestination}
                    scopeBadge={dest.isNational ? labels.badgeNational : labels.badgeInternational}
                    packagesLabel={dest.packagesLabel}
                  />
                </div>
              </ViewTransition>
            );
          })}
        </div>
      )}
    </div>
  );
}
