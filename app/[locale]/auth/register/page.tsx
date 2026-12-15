"use client";

import { useState, useActionState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { register } from "@/app/actions/auth";
import type { AuthResult } from "@/lib/auth/errors";
import { Logo } from "@/components/shared/Logo";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { PageTransition } from "@/components/transitions/PageTransition";
import { IconArrowLeft, IconCheck, IconEye, IconEyeOff } from "@/components/shared/Icons";
import { Link } from "@/lib/i18n/navigation";
import { FALLBACK_IMAGES } from "@/lib/config/images";

const initialState = { success: false, error: "" } as AuthResult;

export default function RegisterPage() {
  const t = useTranslations("auth.register");
  const tAuth = useTranslations("auth");
  const [state, action, pending] = useActionState(register, initialState);
  const [passwordErr, setPasswordErr] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    const password = form.password.value as string;

    if (password.length < 6) {
      setPasswordErr(t("passwordError"));
      e.preventDefault();
      return;
    }

    setPasswordErr("");
  }

  return (
    <PageTransition transitionKey="auth-register">
      <main className="grid min-h-dvh bg-bg lg:grid-cols-2">
        {/* Left scenic brand panel */}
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

        {/* Right form panel */}
        <PageEntrance className="flex items-center justify-center px-6 py-12 sm:px-10">
          <div data-enter="item" className="w-full max-w-md space-y-8">
            <div className="flex items-center justify-between lg:hidden">
              <Logo />
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary"
              >
                <IconArrowLeft className="h-3.5 w-3.5" />
                <span>{tAuth("backToHome")}</span>
              </Link>
            </div>

            <div className="hidden lg:block">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-primary"
              >
                <IconArrowLeft className="h-3.5 w-3.5" />
                <span>{tAuth("backToHome")}</span>
              </Link>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-fg">{t("title")}</h1>

            {state?.success && state?.data?.message ? (
              <div className="space-y-6">
                <div className="flex items-start gap-3 rounded-2xl border border-success/30 bg-success-subtle p-5 text-success">
                  <IconCheck className="mt-0.5 h-5 w-5 shrink-0" />
                  <p className="text-sm font-medium leading-relaxed">{t("confirmationMessage")}</p>
                </div>
                <p className="text-center text-sm text-muted">
                  <Link
                    href="/auth/login"
                    transitionTypes={["nav-back"]}
                    className="font-semibold text-primary hover:underline"
                  >
                    {t("loginLink")}
                  </Link>
                </p>
              </div>
            ) : (
              <>
                <form action={action} onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label
                      htmlFor="full_name"
                      className="mb-1.5 block text-sm font-semibold text-fg"
                    >
                      {t("fullNameLabel")}
                    </label>
                    <input
                      id="full_name"
                      name="full_name"
                      type="text"
                      required
                      minLength={2}
                      autoComplete="name"
                      className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-fg transition-colors focus:border-primary focus:outline-none"
                    />
                  </div>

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

                  <div>
                    <label
                      htmlFor="password"
                      className="mb-1.5 block text-sm font-semibold text-fg"
                    >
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
                        onChange={() => setPasswordErr("")}
                        className="w-full rounded-xl border border-border bg-surface px-4 py-3 pr-11 text-sm text-fg transition-colors focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? tAuth("hidePassword") : tAuth("showPassword")}
                        className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:text-fg"
                      >
                        {showPassword ? (
                          <IconEyeOff className="h-4 w-4" />
                        ) : (
                          <IconEye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {passwordErr && (
                      <p className="mt-1.5 text-sm text-destructive" role="alert">
                        {passwordErr}
                      </p>
                    )}
                  </div>

                  {state?.success === false && !passwordErr && state.error && (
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

                <p className="text-center text-sm text-muted">
                  {t("hasAccount")}{" "}
                  <Link
                    href="/auth/login"
                    transitionTypes={["nav-back"]}
                    className="font-semibold text-primary hover:underline"
                  >
                    {t("loginLink")}
                  </Link>
                </p>
              </>
            )}
          </div>
        </PageEntrance>
      </main>
    </PageTransition>
  );
}
