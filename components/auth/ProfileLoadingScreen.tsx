"use client";

import { Logo } from "@/components/shared/Logo";
import { IconCheck, IconLoader } from "@/components/shared/Icons";

type ProfileLoadingScreenProps = {
  title: string;
  subtitle: string;
  badge?: string;
};

export function ProfileLoadingScreen({ title, subtitle, badge }: ProfileLoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/95 px-6 backdrop-blur-md"
    >
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-border bg-surface p-8 text-center shadow-lg">
        <div className="flex justify-center">
          <Logo />
        </div>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-subtle text-success">
          <IconCheck className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold tracking-tight text-fg">{title}</h2>
          <p className="text-sm leading-relaxed text-muted">{subtitle}</p>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
          <div className="h-full w-1/3 rounded-full bg-primary animate-[loading-sweep_1.3s_ease-in-out_infinite]" />
        </div>

        {badge && (
          <p className="flex items-center justify-center gap-2 text-xs font-medium text-muted">
            <IconLoader className="h-4 w-4 animate-spin text-primary" />
            <span>{badge}</span>
          </p>
        )}
      </div>
    </div>
  );
}
