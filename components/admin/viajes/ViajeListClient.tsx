"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AdminTable } from "@/components/admin/ui/AdminTable";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import type { ActionResult } from "@/types";

export type AdminTripRow = {
  id: string;
  trip_start: string;
  trip_end: string | null;
  status: string;
  clientName: string;
  clientEmail: string;
  packageTitle: string;
};

export type ViajeListClientProps = {
  data: AdminTripRow[];
  searchValue: string;
  labels: {
    title: string;
    create: string;
    search: string;
    edit: string;
    delete: string;
    noResults: string;
    confirmDeleteTitle: string;
    confirmDeleteMessage: string;
    confirmLabel: string;
    cancelLabel: string;
    columnClient: string;
    columnPackage: string;
    columnDates: string;
    columnStatus: string;
    columnActions: string;
    statusLabels: {
      upcoming: string;
      confirmed: string;
      completed: string;
      cancelled: string;
    };
  };
  basePath: string;
  deleteAction: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
};

const STATUS_STYLES: Record<string, string> = {
  upcoming: "bg-primary-subtle text-primary",
  confirmed: "bg-primary-subtle text-primary",
  completed: "bg-success-subtle text-success",
  cancelled: "bg-destructive-subtle text-destructive",
};

export function ViajeListClient({
  data,
  searchValue,
  labels,
  basePath,
  deleteAction,
}: ViajeListClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [, startDeleteTransition] = useTransition();

  const handleSearch = (value: string) => {
    const params = new URLSearchParams();
    if (value) params.set("q", value);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const handleEdit = (id: string) => {
    router.push(`${basePath}/${id}/editar`);
  };

  const handleConfirmDelete = () => {
    if (!deleteId) return;
    const targetId = deleteId;
    setDeleteId(null);
    setActionError(null);
    const fd = new FormData();
    fd.set("id", targetId);
    startDeleteTransition(async () => {
      const res = await deleteAction(null, fd);
      if (res && !res.success) {
        setActionError(res.error ?? "No se pudo completar la operación.");
      } else {
        router.refresh();
      }
    });
  };

  const getStatusLabel = (status: string) => {
    if (status === "upcoming") return labels.statusLabels.upcoming;
    if (status === "confirmed") return labels.statusLabels.confirmed;
    if (status === "completed") return labels.statusLabels.completed;
    if (status === "cancelled") return labels.statusLabels.cancelled;
    return status;
  };

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">{labels.title}</h2>
        <Link
          href={`${basePath}/crear`}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
        >
          {labels.create}
        </Link>
      </div>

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
            key: "clientName",
            label: labels.columnClient,
            render: (row) => (
              <div>
                <p className="font-medium text-fg">{row.clientName}</p>
                <p className="text-xs text-muted">{row.clientEmail}</p>
              </div>
            ),
          },
          { key: "packageTitle", label: labels.columnPackage },
          {
            key: "trip_start",
            label: labels.columnDates,
            render: (row) =>
              row.trip_end ? `${row.trip_start} → ${row.trip_end}` : row.trip_start,
          },
          {
            key: "status",
            label: labels.columnStatus,
            render: (row) => (
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  STATUS_STYLES[row.status] ?? "bg-surface-subtle text-fg"
                }`}
              >
                {getStatusLabel(row.status)}
              </span>
            ),
          },
        ]}
        searchValue={searchValue}
        onSearch={handleSearch}
        onEdit={handleEdit}
        onDelete={setDeleteId}
        labels={{
          search: labels.search,
          edit: labels.edit,
          delete: labels.delete,
          noResults: labels.noResults,
          actions: labels.columnActions,
        }}
      />

      <ConfirmDialog
        open={!!deleteId}
        title={labels.confirmDeleteTitle}
        message={labels.confirmDeleteMessage}
        confirmLabel={labels.confirmLabel}
        cancelLabel={labels.cancelLabel}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
}
