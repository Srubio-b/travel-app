"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AdminTable } from "@/components/admin/ui/AdminTable";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import type { ActionResult } from "@/types";

export type AdminGuiaRow = {
  id: string;
  title: string;
  reading_time_min: number;
  published_at: string | null;
  destinationName: string | null;
};

export type GuiaListClientProps = {
  data: AdminGuiaRow[];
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
    columnTitle: string;
    columnDestination: string;
    columnReadingTime: string;
    columnStatus: string;
    columnActions: string;
    badgePublished: string;
    badgeDraft: string;
    publish: string;
    unpublish: string;
  };
  basePath: string;
  deleteAction: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  togglePublishAction: (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;
};

export function GuiaListClient({
  data,
  searchValue,
  migrationMissing = false,
  labels,
  basePath,
  deleteAction,
  togglePublishAction,
}: GuiaListClientProps) {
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
          { key: "title", label: labels.columnTitle },
          {
            key: "destinationName",
            label: labels.columnDestination,
            render: (row) => row.destinationName ?? "—",
          },
          {
            key: "reading_time_min",
            label: labels.columnReadingTime,
            render: (row) => `${row.reading_time_min} min`,
          },
          {
            key: "published_at",
            label: labels.columnStatus,
            render: (row) =>
              row.published_at ? (
                <span className="text-sm text-success">{labels.badgePublished}</span>
              ) : (
                <span className="text-sm text-muted-foreground">{labels.badgeDraft}</span>
              ),
          },
        ]}
        searchValue={searchValue}
        onSearch={handleSearch}
        onEdit={handleEdit}
        onDelete={setDeleteId}
        actions={(row) => (
          <form
            action={async (formData: FormData) => {
              await togglePublishAction(null, formData);
              router.refresh();
            }}
          >
            <input type="hidden" name="id" value={row.id} />
            <button
              type="submit"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-subtle"
            >
              {row.published_at ? labels.unpublish : labels.publish}
            </button>
          </form>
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
