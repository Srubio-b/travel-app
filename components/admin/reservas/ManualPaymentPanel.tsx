"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatCOP } from "@/lib/format/currency";
import type { ActionResult, Payment } from "@/types";

export interface ManualPaymentPanelProps {
  bookingId: string;
  suggestedAmountCop: number;
  suggestedKind: "deposit" | "balance" | "full";
  payments: Payment[];
  action: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  labels: {
    title: string;
    subtitle: string;
    provider: string;
    providerTransfer: string;
    providerCash: string;
    kind: string;
    kindDeposit: string;
    kindBalance: string;
    kindFull: string;
    amountCop: string;
    reference: string;
    submit: string;
    submitting: string;
    success: string;
    historyTitle: string;
    historyEmpty: string;
  };
}

export function ManualPaymentPanel({
  bookingId,
  suggestedAmountCop,
  suggestedKind,
  payments,
  action,
  labels,
}: ManualPaymentPanelProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(action, null);

  useEffect(() => {
    if (state?.success) {
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="space-y-6 rounded-xl border border-border bg-surface p-6">
      <div>
        <h3 className="text-lg font-semibold text-fg">{labels.title}</h3>
        <p className="mt-1 text-sm text-muted">{labels.subtitle}</p>
      </div>

      {state && !state.success ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm text-destructive">
          {state.error}
        </div>
      ) : null}

      {state?.success ? (
        <div className="rounded-lg border border-success/30 bg-success-subtle px-4 py-3 text-sm text-success">
          {labels.success}
        </div>
      ) : null}

      <form action={formAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <input type="hidden" name="booking_id" value={bookingId} />

        <div>
          <label htmlFor="manual-provider" className="mb-1.5 block text-sm font-medium text-fg">
            {labels.provider}
          </label>
          <select
            id="manual-provider"
            name="provider"
            defaultValue="manual_transfer"
            className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          >
            <option value="manual_transfer">{labels.providerTransfer}</option>
            <option value="manual_cash">{labels.providerCash}</option>
          </select>
        </div>

        <div>
          <label htmlFor="manual-kind" className="mb-1.5 block text-sm font-medium text-fg">
            {labels.kind}
          </label>
          <select
            id="manual-kind"
            name="kind"
            defaultValue={suggestedKind}
            className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          >
            <option value="deposit">{labels.kindDeposit}</option>
            <option value="balance">{labels.kindBalance}</option>
            <option value="full">{labels.kindFull}</option>
          </select>
        </div>

        <div>
          <label htmlFor="manual-amount" className="mb-1.5 block text-sm font-medium text-fg">
            {labels.amountCop} *
          </label>
          <input
            id="manual-amount"
            name="amount_cop"
            type="number"
            min={1000}
            step={1000}
            required
            defaultValue={suggestedAmountCop > 0 ? suggestedAmountCop : ""}
            className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="manual-ref" className="mb-1.5 block text-sm font-medium text-fg">
            {labels.reference}
          </label>
          <input
            id="manual-ref"
            name="provider_reference"
            type="text"
            placeholder="Ej. Nequi-928371"
            className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm text-fg focus:border-primary focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-deep disabled:opacity-50"
          >
            {isPending ? labels.submitting : labels.submit}
          </button>
        </div>
      </form>

      <div className="border-t border-border pt-4">
        <h4 className="mb-3 text-sm font-semibold text-fg">{labels.historyTitle}</h4>
        {payments.length === 0 ? (
          <p className="text-sm text-muted">{labels.historyEmpty}</p>
        ) : (
          <div className="space-y-2">
            {payments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg px-4 py-2.5 text-sm"
              >
                <div>
                  <span className="font-semibold text-fg">{formatCOP(payment.amount_cop)}</span>
                  <span className="ml-2 text-xs text-muted">
                    ({payment.provider} · {payment.kind})
                  </span>
                  <p className="font-mono text-xs text-muted">{payment.provider_reference}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    payment.status === "approved"
                      ? "bg-success-subtle text-success"
                      : payment.status === "pending"
                        ? "bg-accent/15 text-accent"
                        : "bg-destructive-subtle text-destructive"
                  }`}
                >
                  {payment.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
