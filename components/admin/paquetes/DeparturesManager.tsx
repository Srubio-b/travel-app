"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatCOP } from "@/lib/format/currency";
import type { ActionResult, PackageDeparture } from "@/types";

export interface DeparturesManagerProps {
  packageId: string;
  departures: PackageDeparture[];
  migrationMissing?: boolean;
  createAction: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  deleteAction: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  labels: {
    title: string;
    subtitle: string;
    departureDate: string;
    returnDate: string;
    totalSeats: string;
    priceOverride: string;
    notes: string;
    addCta: string;
    adding: string;
    empty: string;
    seatsSummary: string;
    deleteCta: string;
    migrationNotice: string;
    statusLabels: {
      open: string;
      sold_out: string;
      cancelled: string;
    };
  };
}

export function DeparturesManager({
  packageId,
  departures,
  migrationMissing,
  createAction,
  deleteAction,
  labels,
}: DeparturesManagerProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [createState, createFormAction, isCreating] = useActionState(createAction, null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  useEffect(() => {
    if (createState?.success) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [createState, router]);

  const handleDelete = (departureId: string) => {
    setDeleteError(null);
    const fd = new FormData();
    fd.set("id", departureId);
    fd.set("package_id", packageId);
    startDeleteTransition(async () => {
      const res = await deleteAction(null, fd);
      if (res && !res.success) {
        setDeleteError(res.error ?? "No se pudo eliminar la salida.");
      } else {
        router.refresh();
      }
    });
  };

  const getStatusLabel = (status: string) => {
    if (status === "sold_out") return labels.statusLabels.sold_out;
    if (status === "cancelled") return labels.statusLabels.cancelled;
    return labels.statusLabels.open;
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <h2 className="text-lg font-semibold text-fg">{labels.title}</h2>
      <p className="mt-1 text-sm text-muted">{labels.subtitle}</p>

      {migrationMissing ? (
        <div className="mt-4 rounded-lg border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-fg">
          {labels.migrationNotice}
        </div>
      ) : (
        <>
          {createState && !createState.success ? (
            <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm text-destructive">
              {createState.error}
            </div>
          ) : null}

          {deleteError ? (
            <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm text-destructive">
              {deleteError}
            </div>
          ) : null}

          <form
            ref={formRef}
            action={createFormAction}
            className="mt-5 grid grid-cols-1 gap-4 rounded-lg border border-border bg-bg p-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input type="hidden" name="package_id" value={packageId} />

            <div>
              <label htmlFor="dep-date" className="mb-1 block text-xs font-medium text-fg">
                {labels.departureDate} *
              </label>
              <input
                id="dep-date"
                name="departure_date"
                type="date"
                required
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dep-return" className="mb-1 block text-xs font-medium text-fg">
                {labels.returnDate}
              </label>
              <input
                id="dep-return"
                name="return_date"
                type="date"
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dep-seats" className="mb-1 block text-xs font-medium text-fg">
                {labels.totalSeats} *
              </label>
              <input
                id="dep-seats"
                name="total_seats"
                type="number"
                min={1}
                max={200}
                defaultValue={12}
                required
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dep-price" className="mb-1 block text-xs font-medium text-fg">
                {labels.priceOverride}
              </label>
              <input
                id="dep-price"
                name="price_override_cop"
                type="number"
                min={1000}
                step={1000}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="dep-notes" className="mb-1 block text-xs font-medium text-fg">
                {labels.notes}
              </label>
              <input
                id="dep-notes"
                name="notes"
                type="text"
                maxLength={300}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={isCreating}
                className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-deep disabled:opacity-50"
              >
                {isCreating ? labels.adding : labels.addCta}
              </button>
            </div>
          </form>

          <div className="mt-5 space-y-2.5">
            {departures.length === 0 ? (
              <p className="text-sm text-muted">{labels.empty}</p>
            ) : (
              departures.map((dep) => (
                <div
                  key={dep.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-bg px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-fg">
                      {dep.departure_date}
                      {dep.return_date ? ` → ${dep.return_date}` : ""}
                    </p>
                    <p className="text-xs text-muted">
                      {labels.seatsSummary
                        .replace("{booked}", String(dep.booked_seats))
                        .replace("{total}", String(dep.total_seats))}
                      {dep.price_override_cop ? ` · ${formatCOP(dep.price_override_cop)}` : ""}
                      {dep.notes ? ` · ${dep.notes}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        dep.status === "open"
                          ? "bg-success-subtle text-success"
                          : dep.status === "sold_out"
                            ? "bg-accent/15 text-accent"
                            : "bg-destructive-subtle text-destructive"
                      }`}
                    >
                      {getStatusLabel(dep.status)}
                    </span>
                    <button
                      type="button"
                      disabled={isDeleting || dep.status === "cancelled"}
                      onClick={() => handleDelete(dep.id)}
                      className="rounded-md px-2.5 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive-subtle disabled:opacity-40"
                    >
                      {labels.deleteCta}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
}
