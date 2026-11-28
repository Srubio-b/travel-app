"use client";

import { useActionState, useState } from "react";
import { AdminFormLayout } from "@/components/admin/ui/AdminFormLayout";
import type { ActionResult, Provider } from "@/types";

export type ProveedorFormFieldsProps = {
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  initialData?: Partial<Provider>;
  labels: {
    title: string;
    backLabel: string;
    name: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    websiteUrl: string;
    commissionPct: string;
    notes: string;
    isActive: string;
    save: string;
    cancel: string;
  };
  backHref: string;
};

export function ProveedorFormFields({
  action,
  initialData,
  labels,
  backHref,
}: ProveedorFormFieldsProps) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [isActive, setIsActive] = useState(initialData?.is_active ?? true);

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
          <label htmlFor="provider-name" className="mb-1 block text-sm font-medium text-fg">
            {labels.name} <span className="text-destructive">*</span>
          </label>
          <input
            id="provider-name"
            name="name"
            type="text"
            required
            defaultValue={initialData?.name ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="provider-contact-name"
              className="mb-1 block text-sm font-medium text-fg"
            >
              {labels.contactName}
            </label>
            <input
              id="provider-contact-name"
              name="contact_name"
              type="text"
              defaultValue={initialData?.contact_name ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
          <div>
            <label
              htmlFor="provider-contact-phone"
              className="mb-1 block text-sm font-medium text-fg"
            >
              {labels.contactPhone}
            </label>
            <input
              id="provider-contact-phone"
              name="contact_phone"
              type="text"
              defaultValue={initialData?.contact_phone ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="provider-contact-email"
              className="mb-1 block text-sm font-medium text-fg"
            >
              {labels.contactEmail}
            </label>
            <input
              id="provider-contact-email"
              name="contact_email"
              type="email"
              defaultValue={initialData?.contact_email ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
          <div>
            <label htmlFor="provider-commission" className="mb-1 block text-sm font-medium text-fg">
              {labels.commissionPct}
            </label>
            <input
              id="provider-commission"
              name="commission_pct"
              type="number"
              min={0}
              max={100}
              step={0.5}
              defaultValue={initialData?.commission_pct ?? ""}
              className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
            />
          </div>
        </div>

        <div>
          <label htmlFor="provider-website" className="mb-1 block text-sm font-medium text-fg">
            {labels.websiteUrl}
          </label>
          <input
            id="provider-website"
            name="website_url"
            type="url"
            placeholder="https://..."
            defaultValue={initialData?.website_url ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div>
          <label htmlFor="provider-notes" className="mb-1 block text-sm font-medium text-fg">
            {labels.notes}
          </label>
          <textarea
            id="provider-notes"
            name="notes"
            rows={4}
            defaultValue={initialData?.notes ?? ""}
            className="w-full rounded-lg border border-border bg-bg px-4 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            id="provider-is-active"
            name="is_active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-primary focus:ring-primary-subtle"
          />
          <label htmlFor="provider-is-active" className="text-sm font-medium text-fg">
            {labels.isActive}
          </label>
        </div>
      </AdminFormLayout>
    </form>
  );
}
