"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AdminTable } from "@/components/admin/ui/AdminTable";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import type { ActionResult, Provider } from "@/types";

export type ProveedorListClientProps = {
  data: Provider[];
  searchValue: string;
  migrationMissing?: boolean;
  labels: {
    title: string;
    create: string;
    search: string;
    edit: string;
    delete: string;
    noResults: string;
    migrationNotice: string;
    confirmDeleteTitle: string;
    confirmDeleteMessage: string;
    confirmLabel: string;
    cancelLabel: string;
    columnName: string;
    columnContact: string;
    columnPhone: string;
    columnCommission: string;
    columnActive: string;
    columnActions: string;
    yes: string;
    no: string;
  };
  basePath: string;
  deleteAction: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
};

export function ProveedorListClient({
  data,
  searchValue,
  migrationMissing = false,
  labels,
  basePath,
  deleteAction,
}: ProveedorListClientProps) {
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

      {migrationMissing && (
        <div className="mb-6 rounded-xl border border-accent/40 bg-accent-subtle px-4 py-3 text-sm text-accent-foreground">
          {labels.migrationNotice}
        </div>
      )}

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
          { key: "name", label: labels.columnName },
          {
            key: "contact_name",
            label: labels.columnContact,
            render: (row) => row.contact_name ?? row.contact_email ?? "—",
          },
          {
            key: "contact_phone",
            label: labels.columnPhone,
            render: (row) => row.contact_phone ?? "—",
          },
          {
            key: "commission_pct",
            label: labels.columnCommission,
            render: (row) => (row.commission_pct !== null ? `${row.commission_pct}%` : "—"),
          },
          {
            key: "is_active",
            label: labels.columnActive,
            render: (row) =>
              row.is_active ? (
                <span className="text-sm text-success">{labels.yes}</span>
              ) : (
                <span className="text-sm text-muted-foreground">{labels.no}</span>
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
