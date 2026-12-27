import { getTranslations } from "next-intl/server";
import { IconLoader } from "@/components/shared/Icons";

export default async function MiCuentaLoading() {
  const t = await getTranslations("profile");

  return (
    <div className="space-y-8" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-4 text-sm font-medium text-fg">
        <IconLoader className="h-4 w-4 animate-spin text-primary" />
        <span>{t("loadingProfile")}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="rounded-2xl border border-border bg-surface p-6 lg:col-span-5">
          <div className="flex items-center gap-4">
            <div className="h-18 w-18 animate-pulse rounded-full bg-surface-subtle" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-2/3 animate-pulse rounded-lg bg-surface-subtle" />
              <div className="h-4 w-1/2 animate-pulse rounded-lg bg-surface-subtle" />
            </div>
          </div>
          <div className="mt-6 space-y-4 border-t border-border pt-5">
            <div className="h-4 w-3/4 animate-pulse rounded-lg bg-surface-subtle" />
            <div className="h-4 w-2/3 animate-pulse rounded-lg bg-surface-subtle" />
            <div className="h-4 w-1/2 animate-pulse rounded-lg bg-surface-subtle" />
          </div>
        </div>

        <div className="space-y-5 rounded-2xl border border-border bg-surface p-6 sm:p-8 lg:col-span-7">
          <div className="h-6 w-40 animate-pulse rounded-lg bg-surface-subtle" />
          <div className="h-16 w-full animate-pulse rounded-xl bg-surface-subtle" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-surface-subtle" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-surface-subtle" />
          <div className="h-11 w-40 animate-pulse rounded-xl bg-surface-subtle" />
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="h-7 w-44 animate-pulse rounded-lg bg-surface-subtle" />
        <div className="h-4 w-2/3 animate-pulse rounded-lg bg-surface-subtle" />
        <div className="h-36 w-full animate-pulse rounded-2xl bg-surface-subtle" />
      </div>
    </div>
  );
}
