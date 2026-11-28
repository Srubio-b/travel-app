import type { BookingStatus, PaymentKind } from "@/types";

export const DEFAULT_DEPOSIT_RATIO = 0.3;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateBookingCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (const byte of bytes) {
    suffix += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  }
  return `LA-${suffix}`;
}

export function copToCents(amountCop: number): number {
  return Math.max(0, Math.round(amountCop)) * 100;
}

export function centsToCop(amountInCents: number): number {
  return Math.max(0, Math.round(amountInCents / 100));
}

export function computeDepositCop(totalCop: number, ratio = DEFAULT_DEPOSIT_RATIO): number {
  const raw = Math.round((totalCop * ratio) / 1000) * 1000;
  return Math.min(totalCop, Math.max(1000, raw));
}

export interface BookingPaymentSummary {
  totalCop: number;
  depositCop: number;
  amountPaidCop: number;
  remainingCop: number;
  depositRemainingCop: number;
  isCancelled: boolean;
  isPaidInFull: boolean;
  canPayDeposit: boolean;
  canPayBalance: boolean;
  canPayFull: boolean;
  suggestedKind: PaymentKind | null;
  suggestedAmountCop: number;
}

export function computePaymentSummary(input: {
  total_cop: number;
  deposit_cop: number;
  amount_paid_cop: number;
  status: BookingStatus | string;
}): BookingPaymentSummary {
  const totalCop = Math.max(0, input.total_cop);
  const depositCop = Math.min(totalCop, Math.max(0, input.deposit_cop));
  const amountPaidCop = Math.max(0, input.amount_paid_cop);
  const remainingCop = Math.max(0, totalCop - amountPaidCop);
  const depositRemainingCop = Math.max(0, depositCop - amountPaidCop);

  const isCancelled = input.status === "cancelled" || input.status === "refunded";
  const isPaidInFull = !isCancelled && remainingCop === 0 && totalCop > 0;

  const canPayDeposit =
    !isCancelled &&
    remainingCop > 0 &&
    depositRemainingCop > 0 &&
    depositRemainingCop < remainingCop;
  const canPayBalance = !isCancelled && remainingCop > 0 && amountPaidCop > 0;
  const canPayFull = !isCancelled && remainingCop > 0 && amountPaidCop === 0;

  let suggestedKind: PaymentKind | null = null;
  let suggestedAmountCop = 0;

  if (!isCancelled && remainingCop > 0) {
    if (canPayDeposit) {
      suggestedKind = "deposit";
      suggestedAmountCop = depositRemainingCop;
    } else if (canPayBalance) {
      suggestedKind = "balance";
      suggestedAmountCop = remainingCop;
    } else {
      suggestedKind = "full";
      suggestedAmountCop = remainingCop;
    }
  }

  return {
    totalCop,
    depositCop,
    amountPaidCop,
    remainingCop,
    depositRemainingCop,
    isCancelled,
    isPaidInFull,
    canPayDeposit,
    canPayBalance,
    canPayFull,
    suggestedKind,
    suggestedAmountCop,
  };
}
