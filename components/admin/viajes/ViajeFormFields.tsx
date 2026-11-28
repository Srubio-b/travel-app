"use client";

import { useActionState } from "react";
import { AdminFormLayout } from "@/components/admin/ui/AdminFormLayout";
import type { ActionResult } from "@/types";

export type ViajeFormFieldsProps = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  clients: { id: string; full_name: string; email: string }[];
  packages: { id: string; title: string }[];
  initialData?: {
    id?: string;
    client_id?: string;
    package_id?: string;
    booking_date?: string;
    trip_start?: string;
    trip_end?: string | null;
    status?: string;
    notes?: string | null;
  };
  labels: {
    title: string;
    backLabel: string;
    client: string;
    selectClient: string;
    package: string;
    selectPackage: string;
    bookingDate: string;
    tripStart: string;
    tripEnd: string;
    status: string;
    statusUpcoming: string;
    statusCompleted: string;
    statusCancelled: string;
    notes: string;
    save: string;
    cancel: string;
  };
  backHref: string;
};

export function ViajeFormFields({
  action,
  clients,
  packages,
  initialData,
  labels,
  backHref,
}: ViajeFormFieldsProps) {
  const [state, formAction, isPending] = useActionState(action, null);
  const today = new Date().toISOString().slice(0, 10);
  const normalizedStatus =
    initialData?.status === "completed" || initialData?.status === "cancelled"
      ? initialData.status
      : "upcoming";

  return (
    <form action={formAction}>
      {initialData?.id && <input type="hidden" name="id" value={initialData.id} />}

      <AdminFormLayout
        title={labels.title}
        backHref={backHref}
        backLabel={labels.backLabel}
        error={state && !state.success ? state.error : undefined}
        submitLabel={labels.save}
        cancelLabel={labels.cancel}
        isSubmitting={isPending}
      >
        <div>
          <label htmlFor="viaje-client" className="mb-1 block text-sm font-medium text-fg">
            {labels.client} <span className="text-destructive">*</span>
          </label>
          <select
            id="viaje-client"
            name="client_id"
            required
            defaultValue={initialData?.client_id ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          >
            <option value="">{labels.selectClient}</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full_name} ({c.email})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="viaje-package" className="mb-1 block text-sm font-medium text-fg">
            {labels.package} <span className="text-destructive">*</span>
          </label>
          <select
            id="viaje-package"
            name="package_id"
            required
            defaultValue={initialData?.package_id ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          >
            <option value="">{labels.selectPackage}</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="viaje-booking-date" className="mb-1 block text-sm font-medium text-fg">
              {labels.bookingDate} <span className="text-destructive">*</span>
            </label>
            <input
              id="viaje-booking-date"
              name="booking_date"
              type="date"
              required
              defaultValue={initialData?.booking_date ?? today}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
          <div>
            <label htmlFor="viaje-start" className="mb-1 block text-sm font-medium text-fg">
              {labels.tripStart} <span className="text-destructive">*</span>
            </label>
            <input
              id="viaje-start"
              name="trip_start"
              type="date"
              required
              defaultValue={initialData?.trip_start ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
          <div>
            <label htmlFor="viaje-end" className="mb-1 block text-sm font-medium text-fg">
              {labels.tripEnd}
            </label>
            <input
              id="viaje-end"
              name="trip_end"
              type="date"
              defaultValue={initialData?.trip_end ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div>
          <label htmlFor="viaje-status" className="mb-1 block text-sm font-medium text-fg">
            {labels.status} <span className="text-destructive">*</span>
          </label>
          <select
            id="viaje-status"
            name="status"
            required
            defaultValue={normalizedStatus}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          >
            <option value="upcoming">{labels.statusUpcoming}</option>
            <option value="completed">{labels.statusCompleted}</option>
            <option value="cancelled">{labels.statusCancelled}</option>
          </select>
        </div>

        <div>
          <label htmlFor="viaje-notes" className="mb-1 block text-sm font-medium text-fg">
            {labels.notes}
          </label>
          <textarea
            id="viaje-notes"
            name="notes"
            rows={3}
            defaultValue={initialData?.notes ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>
      </AdminFormLayout>
    </form>
  );
}
