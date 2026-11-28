import { getTranslations } from "next-intl/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/utils";
import type { WhatsAppEvent } from "@/types";

type Props = {
  params: Promise<{ locale: string }>;
};

async function loadAnalyticsSummary() {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("whatsapp_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500)
    .returns<WhatsAppEvent[]>();

  const migrationMissing = error?.code === "42P01" || error?.code === "PGRST205";
  if (error && !migrationMissing) {
    throw new Error(error.message);
  }

  const events = data ?? [];
  const nowMs = Date.now();
  const ms7d = 7 * 24 * 60 * 60 * 1000;
  const ms30d = 30 * 24 * 60 * 60 * 1000;

  let clicks7d = 0;
  let clicks30d = 0;
  const packageCounts = new Map<string, number>();
  const sourceCounts = new Map<string, number>();

  for (const ev of events) {
    const age = nowMs - new Date(ev.created_at).getTime();
    if (age <= ms7d) clicks7d += 1;
    if (age <= ms30d) clicks30d += 1;

    if (ev.package_slug) {
      packageCounts.set(ev.package_slug, (packageCounts.get(ev.package_slug) ?? 0) + 1);
    }
    sourceCounts.set(ev.source, (sourceCounts.get(ev.source) ?? 0) + 1);
  }

  return {
    migrationMissing,
    events,
    clicks7d,
    clicks30d,
    topPackages: [...packageCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10),
    bySource: [...sourceCounts.entries()].sort((a, b) => b[1] - a[1]),
  };
}

export default async function AnaliticaPage({ params }: Props) {
  const { locale } = await params;

  const userClient = await createClient();
  await requireAdmin(userClient, locale);

  const [t, { migrationMissing, events, clicks7d, clicks30d, topPackages, bySource }] =
    await Promise.all([getTranslations("admin.analitica"), loadAnalyticsSummary()]);

  const formatTimestamp = (iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-CO", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(date);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-fg">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted">{t("subtitle")}</p>
      </div>

      {migrationMissing && (
        <div className="rounded-xl border border-accent/40 bg-accent-subtle px-4 py-3 text-sm text-accent-foreground">
          {t("migrationNotice")}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <span className="text-xs font-medium text-muted">{t("totalClicks")}</span>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-fg">
            {events.length}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <span className="text-xs font-medium text-muted">{t("last30Days")}</span>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-fg">{clicks30d}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <span className="text-xs font-medium text-muted">{t("last7Days")}</span>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-primary">
            {clicks7d}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top packages */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h3 className="font-display text-base font-semibold text-fg">{t("topPackagesTitle")}</h3>
          {topPackages.length === 0 ? (
            <p className="mt-4 text-sm text-muted">{t("noData")}</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs text-muted">
                  <tr>
                    <th className="pb-2 font-medium">{t("columnPackage")}</th>
                    <th className="pb-2 text-right font-medium">{t("columnClicks")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {topPackages.map(([slug, count]) => (
                    <tr key={slug}>
                      <td className="py-2.5 font-medium text-fg">{slug}</td>
                      <td className="py-2.5 text-right tabular-nums text-fg">{count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Breakdown by placement */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h3 className="font-display text-base font-semibold text-fg">{t("bySourceTitle")}</h3>
          {bySource.length === 0 ? (
            <p className="mt-4 text-sm text-muted">{t("noData")}</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs text-muted">
                  <tr>
                    <th className="pb-2 font-medium">{t("columnSource")}</th>
                    <th className="pb-2 text-right font-medium">{t("columnClicks")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {bySource.map(([source, count]) => (
                    <tr key={source}>
                      <td className="py-2.5 font-medium text-fg">{source}</td>
                      <td className="py-2.5 text-right tabular-nums text-fg">{count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Recent activity */}
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h3 className="font-display text-base font-semibold text-fg">{t("recentEventsTitle")}</h3>
        {events.length === 0 ? (
          <p className="mt-4 text-sm text-muted">{t("noData")}</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted">
                <tr>
                  <th className="pb-2 font-medium">{t("columnDate")}</th>
                  <th className="pb-2 font-medium">{t("columnSource")}</th>
                  <th className="pb-2 font-medium">{t("columnPackage")}</th>
                  <th className="pb-2 font-medium">{t("columnDestination")}</th>
                  <th className="pb-2 font-medium">{t("columnLocale")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {events.slice(0, 25).map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 text-xs text-muted">{formatTimestamp(ev.created_at)}</td>
                    <td className="py-2.5 font-medium text-fg">{ev.source}</td>
                    <td className="py-2.5 text-fg">{ev.package_slug ?? "—"}</td>
                    <td className="py-2.5 text-fg">{ev.destination_slug ?? "—"}</td>
                    <td className="py-2.5 uppercase text-xs text-muted">{ev.locale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
