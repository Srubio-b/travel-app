"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/lib/i18n/navigation";
import {
  IconChevronDown,
  IconMapPin,
  IconPlane,
  IconSearch,
  IconSliders,
  IconX,
} from "@/components/shared/Icons";
import { PACKAGE_EXPERIENCE_TAGS } from "@/lib/config/tags";

type FilterValue = "nacional" | "internacional";

function isFilterValue(value: string): value is FilterValue {
  return value === "nacional" || value === "internacional";
}

export type PackageFilterLabels = {
  filterLabel: string;
  filterAll: string;
  filterNational: string;
  filterInternational: string;
  searchPlaceholder: string;
  allDestinations: string;
  sortLabel: string;
  sortFeatured: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  sortDurationAsc: string;
  clearFilters: string;
  resultsCount: string;
  filterFlightsOnly: string;
  allTags: string;
  tagLabels: Record<string, string>;
};

type PackageFilterProps = {
  destinations: { slug: string; name: string }[];
  labels: PackageFilterLabels;
};

export function PackageFilter({ destinations, labels }: PackageFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentTipo = searchParams.get("tipo") ?? "";
  const currentDestino = searchParams.get("destino") ?? "";
  const currentQ = searchParams.get("q") ?? "";
  const currentSort = searchParams.get("sort") ?? "";
  const currentVuelos = searchParams.get("vuelos") === "1";
  const currentTag = searchParams.get("tag") ?? "";

  const [draftSearch, setDraftSearch] = useState<{ base: string; value: string } | null>(null);
  const searchInput = draftSearch?.base === currentQ ? draftSearch.value : currentQ;
  const [isPending, startFilterTransition] = useTransition();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function updateParams(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, val] of Object.entries(updates)) {
      if (val) {
        params.set(key, val);
      } else {
        params.delete(key);
      }
    }
    const query = params.toString();
    startFilterTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  function handleSearchChange(value: string) {
    setDraftSearch({ base: currentQ, value });
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateParams({ q: value.trim() });
    }, 280);
  }

  function handleClearAll() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setDraftSearch(null);
    startFilterTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  }

  const pills: { value: string; label: string }[] = [
    { value: "", label: labels.filterAll },
    { value: "nacional", label: labels.filterNational },
    { value: "internacional", label: labels.filterInternational },
  ];

  const hasActiveFilters = Boolean(
    (currentTipo && isFilterValue(currentTipo)) ||
    currentDestino ||
    currentQ ||
    currentSort ||
    currentVuelos ||
    currentTag,
  );

  return (
    <div
      aria-busy={isPending}
      className="space-y-4 rounded-3xl border border-border/80 bg-surface/95 p-4 shadow-lg backdrop-blur-md sm:p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Scope segmented pills */}
        <div
          role="radiogroup"
          aria-label={labels.filterLabel}
          className="inline-flex flex-wrap gap-1.5 rounded-xl bg-surface-subtle p-1"
        >
          {pills.map(({ value, label }) => {
            const isActive =
              value === "" ? !currentTipo || !isFilterValue(currentTipo) : currentTipo === value;

            return (
              <button
                key={value || "all"}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => updateParams({ tipo: value })}
                className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold transition-all duration-150 sm:text-sm ${
                  isActive ? "bg-surface text-primary shadow-xs" : "text-muted hover:text-fg"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Search + destination + sort controls */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:items-center">
          {/* Search input */}
          <div className="relative min-w-[200px]">
            <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={labels.searchPlaceholder}
              aria-label={labels.searchPlaceholder}
              className="h-11 w-full rounded-xl border border-border bg-bg pl-10 pr-3 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          {/* Destination select */}
          <div className="relative min-w-[180px]">
            <IconMapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
            <select
              value={currentDestino}
              onChange={(e) => updateParams({ destino: e.target.value })}
              aria-label={labels.allDestinations}
              className="h-11 w-full appearance-none rounded-xl border border-border bg-bg pl-10 pr-9 text-sm text-fg focus:border-primary focus:outline-none"
            >
              <option value="">{labels.allDestinations}</option>
              {destinations.map((dest) => (
                <option key={dest.slug} value={dest.slug}>
                  {dest.name}
                </option>
              ))}
            </select>
            <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          </div>

          {/* Sort select */}
          <div className="relative min-w-[175px]">
            <IconSliders className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <select
              value={currentSort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              aria-label={labels.sortLabel}
              className="h-11 w-full appearance-none rounded-xl border border-border bg-bg pl-10 pr-9 text-sm text-fg focus:border-primary focus:outline-none"
            >
              <option value="">{labels.sortFeatured}</option>
              <option value="price_asc">{labels.sortPriceAsc}</option>
              <option value="price_desc">{labels.sortPriceDesc}</option>
              <option value="duration_asc">{labels.sortDurationAsc}</option>
            </select>
            <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          </div>
        </div>
      </div>

      {/* Experience tags & flights-only bar */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
        <button
          type="button"
          aria-pressed={currentVuelos}
          onClick={() => updateParams({ vuelos: currentVuelos ? "" : "1" })}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
            currentVuelos
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-bg text-fg hover:border-primary/50"
          }`}
        >
          <IconPlane className="h-3.5 w-3.5" />
          <span>{labels.filterFlightsOnly}</span>
        </button>

        <button
          type="button"
          aria-pressed={!currentTag}
          onClick={() => updateParams({ tag: "" })}
          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
            !currentTag
              ? "border-primary/40 bg-primary-subtle text-primary"
              : "border-border bg-bg text-muted hover:text-fg"
          }`}
        >
          {labels.allTags}
        </button>

        {PACKAGE_EXPERIENCE_TAGS.map((tag) => {
          const active = currentTag === tag;
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={active}
              onClick={() => updateParams({ tag: active ? "" : tag })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-bg text-fg hover:border-primary/50"
              }`}
            >
              {labels.tagLabels[tag] ?? tag}
            </button>
          );
        })}
      </div>

      {/* Results count & clear filters bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 text-xs text-muted">
        <span
          className={`inline-flex items-center gap-2 font-medium transition-opacity duration-200 ${
            isPending ? "opacity-70" : "opacity-100"
          }`}
        >
          {isPending && (
            <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-primary" />
          )}
          <span>{labels.resultsCount}</span>
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-primary transition-colors hover:bg-primary-subtle"
          >
            <IconX className="h-3.5 w-3.5" />
            <span>{labels.clearFilters}</span>
          </button>
        )}
      </div>
    </div>
  );
}
