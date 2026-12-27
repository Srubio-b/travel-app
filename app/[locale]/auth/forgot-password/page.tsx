"use client";

import { Suspense, useActionState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { requestPasswordReset } from "@/app/actions/auth";
import type { AuthResult } from "@/lib/auth/errors";
import { Logo } from "@/components/shared/Logo";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { PageTransition } from "@/components/transitions/PageTransition";
import { IconArrowLeft, IconCheck } from "@/components/shared/Icons";
import { Link } from "@/lib/i18n/navigation";
import { FALLBACK_IMAGES } from "@/lib/config/images";

const initialState = { success: false, error: "" } as AuthResult;

function ForgotPasswordForm() {
  const t = useTranslations("auth.forgotPassword");
  const locale = useLocale();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  const [state, action, pending] = useActionState(requestPasswordReset, initialState);

  return (
    <div className="w-full max-w-md space-y-8">
      <div className="flex items-center justify-between lg:hidden">
        <Logo />
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary"
        >
          <IconArrowLeft className="h-3.5 w-3.5" />
          <span>{t("backToLogin")}</span>
        </Link>
      </div>

      <div className="hidden lg:block">
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary"
        >
          <IconArrowLeft className="h-3.5 w-3.5" />
          <span>{t("backToLogin")}</span>
        </Link>
      </div>

      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">{t("title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("subtitle")}</p>
      </div>

      {state?.success ? (
        <div className="space-y-6">
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-success/30 bg-success-subtle p-5 text-success"
          >
            <IconCheck className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm font-medium leading-relaxed">{t("sentMessage")}</p>
          </div>
          <Link
            href="/auth/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
          >
            {t("backToLogin")}
          </Link>
        </div>
      ) : (
        <form action={action} className="space-y-5">
          <input type="hidden" name="locale" value={locale} />

          {errorParam === "link_expired" && !(state?.success === false && state.error) && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
            >
              {t("linkExpiredError")}
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-fg">
              {t("emailLabel")}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-fg transition-colors focus:border-primary focus:outline-none"
            />
          </div>

          {state?.success === false && state.error && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
            >
              {state.error}
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-deep disabled:opacity-50"
          >
            {pending ? `${t("submit")}…` : t("submit")}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ForgotPasswordPage() {
  const tAuth = useTranslations("auth");

  return (
    <PageTransition transitionKey="auth-forgot">
      <main className="grid min-h-dvh bg-bg lg:grid-cols-2">
        <PageEntrance className="relative hidden flex-col justify-between overflow-hidden bg-[#071619] p-12 text-white lg:flex">
          <div data-enter="media" className="pointer-events-none absolute inset-0">
            <Image
              src={FALLBACK_IMAGES.destinationHero}
              alt=""
              fill
              priority
              sizes="50vw"
              className="object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#061316]/90 via-[#061316]/45 to-[#061316]/40" />

          <div data-enter="kicker" className="relative z-10">
            <Logo variant="light" />
          </div>

          <div className="relative z-10 max-w-md space-y-3">
            <p
              data-enter="title"
              className="font-display text-3xl font-bold leading-tight text-white"
            >
              {tAuth("brandTagline")}
            </p>
            <p data-enter="subtitle" className="text-sm leading-relaxed text-white/80">
              {tAuth("brandSubcopy")}
            </p>
          </div>
        </PageEntrance>

        <PageEntrance className="flex items-center justify-center px-6 py-12 sm:px-10">
          <div data-enter="item" className="flex w-full justify-center">
            <Suspense
              fallback={
                <div className="h-80 w-full max-w-md animate-pulse rounded-2xl bg-surface-subtle" />
              }
            >
              <ForgotPasswordForm />
            </Suspense>
          </div>
        </PageEntrance>
      </main>
    </PageTransition>
  );
}
