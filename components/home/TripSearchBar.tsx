"use client";

import { addTransitionType, startTransition, useState, type FormEvent } from "react";
import { useRouter } from "@/lib/i18n/navigation";
import { IconChevronDown, IconGlobe, IconMapPin, IconSearch } from "@/components/shared/Icons";

export type TripSearchBarLabels = {
  scopeLabel: string;
  allLabel: string;
  nationalLabel: string;
  internationalLabel: string;
  destinationLabel: string;
  allDestinationsLabel: string;
  submitLabel: string;
};

type TripSearchBarProps = {
  destinations: { slug: string; name: string; country: string }[];
  labels: TripSearchBarLabels;
};

type ScopeOption = "" | "nacional" | "internacional";

export function TripSearchBar({ destinations, labels }: TripSearchBarProps) {
  const router = useRouter();
  const [scope, setScope] = useState<ScopeOption>("");
  const [destinationSlug, setDestinationSlug] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (scope) params.set("tipo", scope);
    if (destinationSlug) params.set("destino", destinationSlug);
    const query = params.toString();
    startTransition(() => {
      addTransitionType("nav-forward");
      router.push(query ? `/paquetes?${query}` : "/paquetes");
    });
  }

  const scopeOptions: { value: ScopeOption; label: string }[] = [
    { value: "", label: labels.allLabel },
    { value: "nacional", label: labels.nationalLabel },
    { value: "internacional", label: labels.internationalLabel },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-4xl rounded-2xl border border-white/20 bg-surface/95 p-2.5 text-fg shadow-2xl backdrop-blur-md sm:p-3"
    >
      <div className="grid grid-cols-1 items-center gap-2.5 md:grid-cols-12 md:gap-3">
        {/* Scope segmented selector */}
        <div className="md:col-span-5">
          <span className="mb-1.5 flex items-center gap-1.5 px-2 text-xs font-semibold text-muted md:sr-only">
            <IconGlobe className="h-3.5 w-3.5" />
            {labels.scopeLabel}
          </span>
          <div
            role="radiogroup"
            aria-label={labels.scopeLabel}
            className="grid grid-cols-3 rounded-xl bg-surface-subtle p-1"
          >
            {scopeOptions.map((opt) => {
              const active = scope === opt.value;
              return (
                <button
                  key={opt.value || "all"}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setScope(opt.value)}
                  className={`min-h-[40px] rounded-lg px-2.5 text-xs font-semibold transition-all duration-150 sm:text-sm ${
                    active ? "bg-surface text-primary shadow-xs" : "text-muted hover:text-fg"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Destination select */}
        <div className="relative md:col-span-4">
          <label htmlFor="hero-destination" className="sr-only">
            {labels.destinationLabel}
          </label>
          <IconMapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
          <select
            id="hero-destination"
            value={destinationSlug}
            onChange={(e) => setDestinationSlug(e.target.value)}
            className="h-12 w-full appearance-none rounded-xl border border-border bg-bg pl-10 pr-9 text-sm font-medium text-fg transition-colors focus:border-primary focus:outline-none"
          >
            <option value="">{labels.allDestinationsLabel}</option>
            {destinations.map((dest) => (
              <option key={dest.slug} value={dest.slug}>
                {dest.name}, {dest.country}
              </option>
            ))}
          </select>
          <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        </div>

        {/* Submit */}
        <div className="md:col-span-3">
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep"
          >
            <IconSearch className="h-4 w-4 shrink-0" />
            <span>{labels.submitLabel}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
