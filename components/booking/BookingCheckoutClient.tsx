"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCOP } from "@/lib/format/currency";
import type { PaymentKind } from "@/types";

export interface BookingCheckoutClientProps {
  bookingCode: string;
  locale: string;
  totalCop: number;
  depositCop: number;
  amountPaidCop: number;
  remainingCop: number;
  canPayDeposit: boolean;
  canPayBalance: boolean;
  canPayFull: boolean;
  depositAmountNowCop: number;
  showCallbackNotice: boolean;
  whatsappFallbackMessageUrl: string;
  labels: {
    payDepositCta: string;
    payBalanceCta: string;
    payFullCta: string;
    redirectingWompi: string;
    wompiSecureNote: string;
    wompiPendingSetupTitle: string;
    wompiPendingSetupBody: string;
    confirmWhatsAppCta: string;
    callbackSuccess: string;
    callbackRefresh: string;
  };
}

export function BookingCheckoutClient({
  bookingCode,
  locale,
  remainingCop,
  canPayDeposit,
  canPayBalance,
  canPayFull,
  depositAmountNowCop,
  showCallbackNotice,
  whatsappFallbackMessageUrl,
  labels,
}: BookingCheckoutClientProps) {
  const router = useRouter();
  const [loadingKind, setLoadingKind] = useState<PaymentKind | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  const startWompiCheckout = async (kind: PaymentKind) => {
    setLoadingKind(kind);
    setErrorMsg(null);
    setFallbackUrl(null);

    try {
      const response = await fetch("/api/payments/wompi/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_code: bookingCode,
          kind,
          locale: locale === "en" ? "en" : "es",
        }),
      });

      const payload = (await response.json()) as {
        configured?: boolean;
        actionUrl?: string;
        fields?: Record<string, string>;
        whatsappFallbackUrl?: string;
        error?: string;
      };

      if (!response.ok) {
        setErrorMsg(payload.error ?? "No pudimos iniciar el checkout.");
        setLoadingKind(null);
        return;
      }

      if (!payload.configured) {
        setFallbackUrl(payload.whatsappFallbackUrl ?? whatsappFallbackMessageUrl);
        setLoadingKind(null);
        return;
      }

      if (payload.actionUrl && payload.fields) {
        const form = document.createElement("form");
        form.method = "GET";
        form.action = payload.actionUrl;
        for (const [key, value] of Object.entries(payload.fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = key;
          input.value = value;
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
      }
    } catch {
      setErrorMsg("Error de conexión al iniciar el pago.");
      setLoadingKind(null);
    }
  };

  return (
    <div className="space-y-4">
      {showCallbackNotice ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-subtle px-4 py-3 text-sm text-fg">
          <p>{labels.callbackSuccess}</p>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-fg hover:bg-primary-hover"
          >
            {labels.callbackRefresh}
          </button>
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      ) : null}

      {fallbackUrl ? (
        <div className="space-y-3 rounded-xl border border-accent/35 bg-accent/10 p-5">
          <h3 className="text-sm font-semibold text-fg">{labels.wompiPendingSetupTitle}</h3>
          <p className="text-xs leading-relaxed text-fg-muted">{labels.wompiPendingSetupBody}</p>
          <a
            href={fallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center rounded-xl bg-success px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            {labels.confirmWhatsAppCta}
          </a>
        </div>
      ) : (
        <div className="space-y-3">
          {canPayDeposit ? (
            <button
              type="button"
              disabled={loadingKind !== null}
              onClick={() => startWompiCheckout("deposit")}
              className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {loadingKind === "deposit"
                ? labels.redirectingWompi
                : labels.payDepositCta.replace("{amount}", formatCOP(depositAmountNowCop))}
            </button>
          ) : null}

          {canPayBalance ? (
            <button
              type="button"
              disabled={loadingKind !== null}
              onClick={() => startWompiCheckout("balance")}
              className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-fg transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {loadingKind === "balance"
                ? labels.redirectingWompi
                : labels.payBalanceCta.replace("{amount}", formatCOP(remainingCop))}
            </button>
          ) : null}

          {canPayFull ? (
            <button
              type="button"
              disabled={loadingKind !== null}
              onClick={() => startWompiCheckout("full")}
              className={`inline-flex w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition-colors disabled:opacity-50 ${
                canPayDeposit
                  ? "border border-border bg-bg text-fg hover:bg-surface-muted"
                  : "bg-primary text-primary-fg hover:bg-primary-hover"
              }`}
            >
              {loadingKind === "full"
                ? labels.redirectingWompi
                : labels.payFullCta.replace("{amount}", formatCOP(remainingCop))}
            </button>
          ) : null}

          {canPayDeposit || canPayBalance || canPayFull ? (
            <p className="text-center text-xs text-fg-muted">{labels.wompiSecureNote}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
