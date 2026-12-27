"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AdminTable } from "@/components/admin/ui/AdminTable";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { formatCOP } from "@/lib/format/currency";
import { buildWhatsAppUrl } from "@/lib/config/site";
import type { ActionResult, BookingStatus } from "@/types";

export interface AdminBookingRow {
  id: string;
  booking_code: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  package_title: string;
  total_cop: number;
  deposit_cop: number;
  amount_paid_cop: number;
  status: BookingStatus;
}

export interface ReservaListClientProps {
  data: AdminBookingRow[];
  searchValue: string;
  locale: string;
  siteUrl: string;
  basePath: string;
  migrationMissing?: boolean;
  migrationNotice: string;
  cancelAction: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  labels: {
    title: string;
    create: string;
    edit: string;
    delete: string;
    confirmDeleteTitle: string;
    confirmDeleteMessage: string;
    confirmLabel: string;
    cancelLabel: string;
    search: string;
    noResults: string;
    columnCode: string;
    columnClient: string;
    columnPackage: string;
    columnTotal: string;
    columnPaid: string;
    columnStatus: string;
    columnActions: string;
    copyLink: string;
    copiedLink: string;
    sendWhatsApp: string;
    statusLabels: {
      pending_deposit: string;
      deposit_paid: string;
      paid_in_full: string;
      cancelled: string;
      refunded: string;
    };
  };
}

const STATUS_BADGES: Record<BookingStatus, string> = {
  pending_deposit: "bg-accent/15 text-accent",
  deposit_paid: "bg-primary-subtle text-primary",
  paid_in_full: "bg-success-subtle text-success",
  cancelled: "bg-destructive-subtle text-destructive",
  refunded: "bg-surface-subtle text-muted",
};

export function ReservaListClient({
  data,
  searchValue,
  locale,
  siteUrl,
  basePath,
  migrationMissing,
  migrationNotice,
  cancelAction,
  labels,
}: ReservaListClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [, startCancelTransition] = useTransition();

  const handleSearch = (value: string) => {
    const params = new URLSearchParams();
    if (value) params.set("q", value);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const handleEdit = (id: string) => {
    router.push(`${basePath}/${id}/editar`);
  };

  const handleConfirmCancel = () => {
    if (!cancelId) return;
    const targetId = cancelId;
    setCancelId(null);
    setActionError(null);
    const fd = new FormData();
    fd.set("id", targetId);
    startCancelTransition(async () => {
      const res = await cancelAction(null, fd);
      if (res && !res.success) {
        setActionError(res.error ?? "No se pudo cancelar la reserva.");
      } else {
        router.refresh();
      }
    });
  };

  const getCheckoutUrl = (bookingCode: string) => `${siteUrl}/${locale}/reservar/${bookingCode}`;

  const handleCopyLink = async (row: AdminBookingRow) => {
    try {
      await navigator.clipboard.writeText(getCheckoutUrl(row.booking_code));
      setCopiedId(row.id);
      setTimeout(() => setCopiedId((prev) => (prev === row.id ? null : prev)), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const buildBookingWhatsAppLink = (row: AdminBookingRow) => {
    const url = getCheckoutUrl(row.booking_code);
    const remaining = Math.max(0, row.total_cop - row.amount_paid_cop);
    const message =
      locale === "en"
        ? `Hi ${row.client_name}, here is your booking link (${row.booking_code}) for "${row.package_title}". Total: ${formatCOP(row.total_cop)}, Paid: ${formatCOP(row.amount_paid_cop)}, Balance: ${formatCOP(remaining)}. Complete your payment here: ${url}`
        : `Hola ${row.client_name}, aquí tienes el enlace de tu reserva (${row.booking_code}) para "${row.package_title}". Total: ${formatCOP(row.total_cop)}, Abonado: ${formatCOP(row.amount_paid_cop)}, Saldo: ${formatCOP(remaining)}. Puedes gestionar o pagar aquí: ${url}`;
    return buildWhatsAppUrl(message);
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-fg">{labels.title}</h2>
        <Link
          href={`${basePath}/crear`}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-deep"
        >
          {labels.create}
        </Link>
      </div>

      {migrationMissing ? (
        <div className="mb-6 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-fg">
          {migrationNotice}
        </div>
      ) : null}

      {actionError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      )}

      <AdminTable
        data={data}
        columns={[
          {
            key: "booking_code",
            label: labels.columnCode,
            render: (row) => (
              <Link
                href={`/${locale}/reservar/${row.booking_code}`}
                target="_blank"
                className="font-mono text-xs font-semibold text-primary hover:underline"
              >
                {row.booking_code}
              </Link>
            ),
          },
          {
            key: "client_name",
            label: labels.columnClient,
            render: (row) => (
              <div>
                <p className="font-medium text-fg">{row.client_name}</p>
                <p className="text-xs text-muted">{row.client_phone}</p>
              </div>
            ),
          },
          { key: "package_title", label: labels.columnPackage },
          {
            key: "total_cop",
            label: labels.columnTotal,
            render: (row) => formatCOP(row.total_cop),
          },
          {
            key: "amount_paid_cop",
            label: labels.columnPaid,
            render: (row) => (
              <div>
                <p className="font-medium text-fg">{formatCOP(row.amount_paid_cop)}</p>
                <p className="text-xs text-muted">Min: {formatCOP(row.deposit_cop)}</p>
              </div>
            ),
          },
          {
            key: "status",
            label: labels.columnStatus,
            render: (row) => (
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  STATUS_BADGES[row.status] ?? "bg-surface-subtle text-fg"
                }`}
              >
                {labels.statusLabels[row.status] ?? row.status}
              </span>
            ),
          },
        ]}
        searchValue={searchValue}
        onSearch={handleSearch}
        onEdit={handleEdit}
        onDelete={setCancelId}
        actions={(row) => (
          <>
            <button
              type="button"
              onClick={() => handleCopyLink(row)}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-fg transition-colors hover:bg-surface-subtle"
            >
              {copiedId === row.id ? labels.copiedLink : labels.copyLink}
            </button>
            <a
              href={buildBookingWhatsAppLink(row)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md px-2.5 py-1 text-xs font-medium text-success transition-colors hover:bg-success-subtle"
            >
              {labels.sendWhatsApp}
            </a>
          </>
        )}
        labels={{
          search: labels.search,
          edit: labels.edit,
          delete: labels.delete,
          noResults: labels.noResults,
          actions: labels.columnActions,
        }}
      />

      <ConfirmDialog
        open={!!cancelId}
        title={labels.confirmDeleteTitle}
        message={labels.confirmDeleteMessage}
        confirmLabel={labels.confirmLabel}
        cancelLabel={labels.cancelLabel}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelId(null)}
      />
    </>
  );
}
