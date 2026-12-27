"use client";

import { useActionState, useState } from "react";
import { AdminFormLayout } from "@/components/admin/ui/AdminFormLayout";
import { computeDepositCop } from "@/lib/payments/calculations";
import { formatCOP } from "@/lib/format/currency";
import type { ActionResult, BookingStatus } from "@/types";

export interface PackageOption {
  id: string;
  title: string;
  price: number;
}

export interface ReservaFormFieldsProps {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  title: string;
  backHref: string;
  packages: PackageOption[];
  mode: "create" | "edit";
  initialValues?: {
    id: string;
    booking_code: string;
    package_id: string;
    client_name: string;
    client_email: string;
    client_phone: string;
    client_document: string | null;
    travelers_count: number;
    travel_date: string | null;
    total_cop: number;
    deposit_cop: number;
    status: BookingStatus;
    internal_notes: string | null;
  };
  labels: {
    package: string;
    selectPackage: string;
    clientName: string;
    clientEmail: string;
    clientPhone: string;
    clientDocument: string;
    travelersCount: string;
    travelDate: string;
    totalCop: string;
    depositCop: string;
    status: string;
    internalNotes: string;
    save: string;
    cancel: string;
    statusOptions: {
      pending_deposit: string;
      deposit_paid: string;
      paid_in_full: string;
      cancelled: string;
      refunded: string;
    };
  };
}

export function ReservaFormFields({
  action,
  title,
  backHref,
  packages,
  mode,
  initialValues,
  labels,
}: ReservaFormFieldsProps) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [selectedPkgId, setSelectedPkgId] = useState(initialValues?.package_id ?? "");
  const [travelersCount, setTravelersCount] = useState(initialValues?.travelers_count ?? 1);
  const [totalCop, setTotalCop] = useState<number>(initialValues?.total_cop ?? 0);
  const [depositCop, setDepositCop] = useState<number>(initialValues?.deposit_cop ?? 0);

  const handlePackageChange = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    if (mode === "create") {
      const pkg = packages.find((p) => p.id === pkgId);
      if (pkg) {
        const nextTotal = Math.max(1000, Math.round(pkg.price * Math.max(1, travelersCount)));
        setTotalCop(nextTotal);
        setDepositCop(computeDepositCop(nextTotal));
      }
    }
  };

  const handleTravelersChange = (nextCount: number) => {
    const safeCount = Number.isFinite(nextCount) && nextCount >= 1 ? nextCount : 1;
    setTravelersCount(safeCount);
    if (mode === "create") {
      const pkg = packages.find((p) => p.id === selectedPkgId);
      if (pkg) {
        const nextTotal = Math.max(1000, Math.round(pkg.price * safeCount));
        setTotalCop(nextTotal);
        setDepositCop(computeDepositCop(nextTotal));
      }
    }
  };

  const handleTotalChange = (nextTotal: number) => {
    const safeTotal = Number.isFinite(nextTotal) ? nextTotal : 0;
    setTotalCop(safeTotal);
    if (mode === "create" && safeTotal >= 1000) {
      setDepositCop(computeDepositCop(safeTotal));
    }
  };

  const selectedPkgTitle =
    packages.find((p) => p.id === (initialValues?.package_id ?? selectedPkgId))?.title ?? "";

  return (
    <form action={formAction}>
      {initialValues?.id ? <input type="hidden" name="id" value={initialValues.id} /> : null}
      <AdminFormLayout
        title={title}
        backHref={backHref}
        backLabel={labels.cancel}
        error={state && !state.success ? state.error : undefined}
        submitLabel={labels.save}
        cancelLabel={labels.cancel}
        isSubmitting={isPending}
      >
        {mode === "create" ? (
          <div>
            <label htmlFor="reserva-package" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.package} *
            </label>
            <select
              id="reserva-package"
              name="package_id"
              required
              value={selectedPkgId}
              onChange={(e) => handlePackageChange(e.target.value)}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
            >
              <option value="">{labels.selectPackage}</option>
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.title} — {formatCOP(pkg.price)}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm">
            <span className="font-medium text-muted">{labels.package}: </span>
            <span className="font-semibold text-fg">{selectedPkgTitle}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reserva-name" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.clientName} *
            </label>
            <input
              id="reserva-name"
              name="client_name"
              type="text"
              required
              readOnly={mode === "edit"}
              defaultValue={initialValues?.client_name ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none read-only:bg-surface-subtle"
            />
          </div>

          <div>
            <label htmlFor="reserva-email" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.clientEmail} *
            </label>
            <input
              id="reserva-email"
              name="client_email"
              type="email"
              required
              readOnly={mode === "edit"}
              defaultValue={initialValues?.client_email ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none read-only:bg-surface-subtle"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reserva-phone" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.clientPhone} *
            </label>
            <input
              id="reserva-phone"
              name="client_phone"
              type="tel"
              required
              readOnly={mode === "edit"}
              placeholder="+57 318 370 0886"
              defaultValue={initialValues?.client_phone ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none read-only:bg-surface-subtle"
            />
          </div>

          <div>
            <label htmlFor="reserva-document" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.clientDocument}
            </label>
            <input
              id="reserva-document"
              name="client_document"
              type="text"
              readOnly={mode === "edit"}
              defaultValue={initialValues?.client_document ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none read-only:bg-surface-subtle"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reserva-travelers" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.travelersCount} *
            </label>
            <input
              id="reserva-travelers"
              name="travelers_count"
              type="number"
              min={1}
              max={40}
              required
              value={travelersCount}
              onChange={(e) => handleTravelersChange(Number(e.target.value))}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reserva-date" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.travelDate}
            </label>
            <input
              id="reserva-date"
              name="travel_date"
              type="date"
              defaultValue={initialValues?.travel_date ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="reserva-total" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.totalCop} *
            </label>
            <input
              id="reserva-total"
              name="total_cop"
              type="number"
              min={1000}
              step={1000}
              required
              value={totalCop || ""}
              onChange={(e) => handleTotalChange(Number(e.target.value))}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reserva-deposit" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.depositCop} *
            </label>
            <input
              id="reserva-deposit"
              name="deposit_cop"
              type="number"
              min={1000}
              step={1000}
              required
              value={depositCop || ""}
              onChange={(e) => setDepositCop(Number(e.target.value))}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {mode === "edit" ? (
          <div>
            <label htmlFor="reserva-status" className="mb-1.5 block text-sm font-medium text-fg">
              {labels.status}
            </label>
            <select
              id="reserva-status"
              name="status"
              defaultValue={initialValues?.status ?? "pending_deposit"}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
            >
              <option value="pending_deposit">{labels.statusOptions.pending_deposit}</option>
              <option value="deposit_paid">{labels.statusOptions.deposit_paid}</option>
              <option value="paid_in_full">{labels.statusOptions.paid_in_full}</option>
              <option value="cancelled">{labels.statusOptions.cancelled}</option>
              <option value="refunded">{labels.statusOptions.refunded}</option>
            </select>
          </div>
        ) : null}

        <div>
          <label htmlFor="reserva-notes" className="mb-1.5 block text-sm font-medium text-fg">
            {labels.internalNotes}
          </label>
          <textarea
            id="reserva-notes"
            name="internal_notes"
            rows={3}
            defaultValue={initialValues?.internal_notes ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          />
        </div>
      </AdminFormLayout>
    </form>
  );
}
