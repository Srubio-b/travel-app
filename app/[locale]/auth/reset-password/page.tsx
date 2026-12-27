"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { resetPassword } from "@/app/actions/auth";
import type { AuthResult } from "@/lib/auth/errors";
import { Logo } from "@/components/shared/Logo";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { PageTransition } from "@/components/transitions/PageTransition";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconCheck,
  IconEye,
  IconEyeOff,
  IconLoader,
} from "@/components/shared/Icons";
import { Link } from "@/lib/i18n/navigation";
import { FALLBACK_IMAGES } from "@/lib/config/images";

const initialState = { success: false, error: "" } as AuthResult;

export default function ResetPasswordPage() {
  const t = useTranslations("auth.resetPassword");
  const tForgot = useTranslations("auth.forgotPassword");
  const tAuth = useTranslations("auth");
  const locale = useLocale();
  const [state, action, pending] = useActionState(resetPassword, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const formData = new FormData(e.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirm_password") ?? "");

    if (password.length < 6) {
      setClientError(t("passwordError"));
      e.preventDefault();
      return;
    }

    if (password !== confirmPassword) {
      setClientError(t("mismatchError"));
      e.preventDefault();
      return;
    }

    setClientError("");
  }

  return (
    <PageTransition transitionKey="auth-reset">
      <main className="grid min-h-dvh bg-bg lg:grid-cols-2">
        <PageEntrance className="relative hidden flex-col justify-between overflow-hidden bg-[#071619] p-12 text-white lg:flex">
          <div data-enter="media" className="pointer-events-none absolute inset-0">
            <Image
              src={FALLBACK_IMAGES.hero}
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
          <div data-enter="item" className="w-full max-w-md space-y-8">
            <div className="flex items-center justify-between lg:hidden">
              <Logo />
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary"
              >
                <IconArrowLeft className="h-3.5 w-3.5" />
                <span>{tForgot("backToLogin")}</span>
              </Link>
            </div>

            <div className="hidden lg:block">
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary"
              >
                <IconArrowLeft className="h-3.5 w-3.5" />
                <span>{tForgot("backToLogin")}</span>
              </Link>
            </div>

            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-fg">
                {t("title")}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t("subtitle")}</p>
            </div>

            {state?.success ? (
              <div className="space-y-6">
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-2xl border border-success/30 bg-success-subtle p-5 text-success"
                >
                  <IconCheck className="mt-0.5 h-5 w-5 shrink-0" />
                  <p className="text-sm font-medium leading-relaxed">{t("successMessage")}</p>
                </div>
                <Link
                  href="/mi-cuenta/perfil"
                  className="inline-flex w-full items-center justify-center rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
                >
                  {t("goToLogin")}
                </Link>
              </div>
            ) : (
              <form action={action} onSubmit={handleSubmit} className="space-y-5">
                <input type="hidden" name="locale" value={locale} />

                <div>
                  <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-fg">
                    {t("passwordLabel")}
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      onChange={() => setClientError("")}
                      className="w-full rounded-xl border border-border bg-surface px-4 py-3 pr-11 text-sm text-fg transition-colors focus:border-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? tAuth("hidePassword") : tAuth("showPassword")}
                      className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-all duration-150 hover:text-fg active:scale-95"
                    >
                      {showPassword ? (
                        <IconEyeOff className="h-4 w-4" />
                      ) : (
                        <IconEye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirm_password"
                    className="mb-1.5 block text-sm font-semibold text-fg"
                  >
                    {t("confirmLabel")}
                  </label>
                  <input
                    id="confirm_password"
                    name="confirm_password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    onChange={() => setClientError("")}
                    className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-fg transition-colors focus:border-primary focus:outline-none"
                  />
                </div>

                {clientError && (
                  <div
                    role="alert"
                    className="flex animate-[auth-shake_280ms_ease-in-out] items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
                  >
                    <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{clientError}</span>
                  </div>
                )}

                {state?.success === false && !clientError && state.error && (
                  <div className="space-y-2">
                    <div
                      role="alert"
                      className="flex animate-[auth-shake_280ms_ease-in-out] items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
                    >
                      <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{state.error}</span>
                    </div>
                    <p className="text-center text-sm text-muted">
                      <Link
                        href="/auth/forgot-password"
                        className="font-semibold text-primary hover:underline"
                      >
                        {t("requestNewLink")}
                      </Link>
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pending}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-90 ${
                    pending
                      ? "bg-primary-deep text-primary-foreground"
                      : "bg-primary text-primary-foreground hover:bg-primary-deep active:bg-primary-deep"
                  }`}
                >
                  {pending ? (
                    <>
                      <IconLoader className="h-4 w-4 shrink-0 animate-spin" />
                      <span>{t("submitting")}</span>
                    </>
                  ) : (
                    <span>{t("submit")}</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </PageEntrance>
      </main>
    </PageTransition>
  );
}
