"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCOP } from "@/lib/format/currency";
import { computeDepositCop } from "@/lib/payments/calculations";

export interface PublicDepartureOption {
  id: string;
  departureDate: string;
  returnDate: string | null;
  totalSeats: number;
  bookedSeats: number;
  priceOverrideCop: number | null;
  status: string;
  notes: string | null;
}

export interface DepartureBookingCardProps {
  basePriceCop: number;
  departures: PublicDepartureOption[];
  labels: {
    directTitle: string;
    directSubtitle: string;
    selectDeparture: string;
    seatsLeft: string;
    soldOut: string;
    perPersonPrice: string;
    travelersCountLabel: string;
    nameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    documentLabel: string;
    depositPreview: string;
    reserveNowCta: string;
    reserving: string;
    directErrorGeneric: string;
  };
}

export function DepartureBookingCard({
  basePriceCop,
  departures,
  labels,
}: DepartureBookingCardProps) {
  const router = useRouter();
  const openDepartures = departures.filter(
    (d) => d.status === "open" && d.totalSeats - d.bookedSeats > 0,
  );

  const [selectedId, setSelectedId] = useState<string>(openDepartures[0]?.id ?? "");
  const [travelersCount, setTravelersCount] = useState<number>(1);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientDocument, setClientDocument] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (departures.length === 0) {
    return null;
  }

  const activeDep = openDepartures.find((d) => d.id === selectedId) ?? openDepartures[0] ?? null;
  const maxSeats = activeDep ? Math.max(1, activeDep.totalSeats - activeDep.bookedSeats) : 1;
  const effectiveUnitPrice = activeDep?.priceOverrideCop ?? basePriceCop;
  const safeCount = Math.min(maxSeats, Math.max(1, travelersCount));
  const totalCop = effectiveUnitPrice * safeCount;
  const depositCop = computeDepositCop(totalCop);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDep) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/bookings/direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departure_id: activeDep.id,
          travelers_count: safeCount,
          client_name: clientName,
          client_email: clientEmail,
          client_phone: clientPhone,
          client_document: clientDocument || null,
        }),
      });

      const payload = (await res.json()) as { checkoutPath?: string; error?: string };
      if (!res.ok || !payload.checkoutPath) {
        setErrorMsg(payload.error ?? labels.directErrorGeneric);
        setSubmitting(false);
        return;
      }

      router.push(payload.checkoutPath);
    } catch {
      setErrorMsg(labels.directErrorGeneric);
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <h3 className="font-display text-lg font-semibold text-fg">{labels.directTitle}</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted">{labels.directSubtitle}</p>

      <div className="mt-4 space-y-2">
        {departures.map((dep) => {
          const remaining = Math.max(0, dep.totalSeats - dep.bookedSeats);
          const isOpen = dep.status === "open" && remaining > 0;
          const isSelected = activeDep?.id === dep.id && isOpen;
          const unitPrice = dep.priceOverrideCop ?? basePriceCop;

          return (
            <button
              key={dep.id}
              type="button"
              disabled={!isOpen}
              onClick={() => {
                setSelectedId(dep.id);
                setTravelersCount((prev) => Math.min(prev, Math.max(1, remaining)));
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                !isOpen
                  ? "cursor-not-allowed border-border bg-surface-muted/60 opacity-60"
                  : isSelected
                    ? "border-primary bg-primary-subtle/50"
                    : "border-border bg-bg hover:border-primary/50"
              }`}
            >
              <div>
                <p className="font-semibold text-fg">
                  {dep.departureDate}
                  {dep.returnDate ? ` → ${dep.returnDate}` : ""}
                </p>
                <p className="mt-0.5 text-muted">
                  {labels.perPersonPrice.replace("{price}", formatCOP(unitPrice))}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isOpen
                    ? "bg-success-subtle text-success"
                    : "bg-destructive-subtle text-destructive"
                }`}
              >
                {isOpen ? labels.seatsLeft.replace("{count}", String(remaining)) : labels.soldOut}
              </span>
            </button>
          );
        })}
      </div>

      {activeDep ? (
        <form onSubmit={handleSubmit} className="mt-5 space-y-3 border-t border-border pt-4">
          {errorMsg ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive-subtle px-3 py-2 text-xs text-destructive">
              {errorMsg}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="dep-travelers" className="mb-1 block text-xs font-medium text-fg">
                {labels.travelersCountLabel}
              </label>
              <input
                id="dep-travelers"
                type="number"
                min={1}
                max={Math.min(20, maxSeats)}
                required
                value={safeCount}
                onChange={(e) => setTravelersCount(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dep-doc" className="mb-1 block text-xs font-medium text-fg">
                {labels.documentLabel}
              </label>
              <input
                id="dep-doc"
                type="text"
                value={clientDocument}
                onChange={(e) => setClientDocument(e.target.value)}
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dep-name" className="mb-1 block text-xs font-medium text-fg">
              {labels.nameLabel} *
            </label>
            <input
              id="dep-name"
              type="text"
              required
              minLength={2}
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg focus:border-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="dep-email" className="mb-1 block text-xs font-medium text-fg">
                {labels.emailLabel} *
              </label>
              <input
                id="dep-email"
                type="email"
                required
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dep-phone" className="mb-1 block text-xs font-medium text-fg">
                {labels.phoneLabel} *
              </label>
              <input
                id="dep-phone"
                type="tel"
                required
                placeholder="+57 318 370 0886"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-xs text-fg focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <p className="rounded-lg bg-bg px-3 py-2 text-xs font-medium text-fg">
            {labels.depositPreview.replace("{amount}", formatCOP(depositCop))}
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center rounded-xl bg-fg px-4 py-2.5 text-xs font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? labels.reserving : labels.reserveNowCta}
          </button>
        </form>
      ) : null}
    </section>
  );
}
