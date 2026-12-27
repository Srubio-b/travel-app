"use client";

import { Suspense, useActionState, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { register } from "@/app/actions/auth";
import type { AuthResult } from "@/lib/auth/errors";
import { Logo } from "@/components/shared/Logo";
import { PageEntrance } from "@/components/shared/PageEntrance";
import { PageTransition } from "@/components/transitions/PageTransition";
import { ProfileLoadingScreen } from "@/components/auth/ProfileLoadingScreen";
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
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function RegisterForm() {
  const t = useTranslations("auth.register");
  const tAuth = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") || "";

  const [state, action, pending] = useActionState(register, initialState);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    full_name?: string;
    email?: string;
    password?: string;
  }>({});

  const isRedirecting = Boolean(state?.success && state.data?.redirectTo);
  const isDuplicateEmail = Boolean(state?.success === false && state.code === "email_exists");
  const serverField = state?.success === false ? state.field : undefined;

  const nameHasError = Boolean(
    fieldErrors.full_name ||
    (serverField === "full_name" && state?.success === false && state.error),
  );
  const emailHasError = Boolean(
    fieldErrors.email ||
    isDuplicateEmail ||
    (serverField === "email" && state?.success === false && state.error),
  );
  const passwordHasError = Boolean(
    fieldErrors.password || (serverField === "password" && state?.success === false && state.error),
  );
  const passwordIsValid = password.length >= 6;

  useEffect(() => {
    if (!state?.success || !state.data?.redirectTo) return;
    const target = state.data.redirectTo;
    window.dispatchEvent(new Event("la-auth-profile-updated"));
    router.refresh();
    const timer = window.setTimeout(() => {
      router.push(target);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [state, router]);

  const loginHref = redirectParam
    ? `/auth/login?redirect=${encodeURIComponent(redirectParam)}`
    : "/auth/login";

  const loginWithEmailHref = email.trim()
    ? `/auth/login?email=${encodeURIComponent(email.trim())}${redirectParam ? `&redirect=${encodeURIComponent(redirectParam)}` : ""}`
    : loginHref;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const nextErrors: { full_name?: string; email?: string; password?: string } = {};

    if (fullName.trim().length < 2) {
      nextErrors.full_name = t("nameError");
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = t("emailError");
    }
    if (password.length < 6) {
      nextErrors.password = t("passwordError");
    }

    if (nextErrors.full_name || nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors);
      e.preventDefault();
      return;
    }

    setFieldErrors({});
  }

  if (isRedirecting) {
    return (
      <ProfileLoadingScreen
        title={t("confirmationTitle")}
        subtitle={tAuth("loadingProfile")}
        badge={tAuth("loadingSubcopy")}
      />
    );
  }

  const confirmedEmail = state?.success ? (state.data?.email ?? email.trim()) : email.trim();

  return (
    <div className="w-full max-w-md space-y-8">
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

      {state?.success && state.data?.requiresEmailConfirmation ? (
        <div className="space-y-6">
          <div
            role="status"
            className="space-y-3 rounded-2xl border border-success/30 bg-success-subtle p-6 text-success"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success text-white">
                <IconCheck className="h-4 w-4" />
              </span>
              <h2 className="font-display text-lg font-bold">{t("confirmationTitle")}</h2>
            </div>
            <p className="text-sm font-medium leading-relaxed text-fg/90">
              {t("confirmationForEmail", { email: confirmedEmail })}
            </p>
          </div>
          <Link
            href={loginWithEmailHref}
            transitionTypes={["nav-back"]}
            className="flex w-full cursor-pointer items-center justify-center rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:bg-primary-deep active:scale-[0.98]"
          >
            {t("goToLoginWithEmail")}
          </Link>
        </div>
      ) : (
        <>
          <form action={action} onSubmit={handleSubmit} noValidate className="space-y-5">
            <input type="hidden" name="redirect" value={redirectParam} />
            <input type="hidden" name="locale" value={locale} />

            <div>
              <label htmlFor="full_name" className="mb-1.5 block text-sm font-semibold text-fg">
                {t("fullNameLabel")}
              </label>
              <input
                id="full_name"
                name="full_name"
                type="text"
                required
                minLength={2}
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.full_name) {
                    setFieldErrors((prev) => ({ ...prev, full_name: undefined }));
                  }
                }}
                aria-invalid={nameHasError || undefined}
                className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm text-fg transition-colors focus:outline-none ${
                  nameHasError
                    ? "border-destructive bg-destructive-subtle/20 focus:border-destructive"
                    : "border-border focus:border-primary"
                }`}
              />
              {fieldErrors.full_name && (
                <p className="mt-1.5 text-xs font-medium text-destructive" role="alert">
                  {fieldErrors.full_name}
                </p>
              )}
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
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                aria-invalid={emailHasError || undefined}
                className={`w-full rounded-xl border bg-surface px-4 py-3 text-sm text-fg transition-colors focus:outline-none ${
                  emailHasError
                    ? "border-destructive bg-destructive-subtle/20 focus:border-destructive"
                    : "border-border focus:border-primary"
                }`}
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs font-medium text-destructive" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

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
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  aria-invalid={passwordHasError || undefined}
                  className={`w-full rounded-xl border bg-surface px-4 py-3 pr-11 text-sm text-fg transition-colors focus:outline-none ${
                    passwordHasError
                      ? "border-destructive bg-destructive-subtle/20 focus:border-destructive"
                      : "border-border focus:border-primary"
                  }`}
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
              {fieldErrors.password ? (
                <p className="mt-1.5 text-xs font-medium text-destructive" role="alert">
                  {fieldErrors.password}
                </p>
              ) : (
                <p
                  className={`mt-1.5 flex items-center gap-1.5 text-xs font-medium transition-colors ${
                    passwordIsValid ? "text-success" : "text-muted"
                  }`}
                >
                  {passwordIsValid && <IconCheck className="h-3.5 w-3.5 shrink-0" />}
                  <span>{passwordIsValid ? t("passwordValid") : t("passwordHint")}</span>
                </p>
              )}
            </div>

            {isDuplicateEmail && state?.success === false && (
              <div
                role="alert"
                className="space-y-3 rounded-xl border border-destructive/30 bg-destructive-subtle p-4 text-sm text-destructive animate-[auth-shake_280ms_ease-in-out]"
              >
                <div className="flex items-start gap-2.5 font-medium">
                  <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{state.error}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href={loginWithEmailHref}
                    className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-all duration-150 hover:bg-primary-deep active:scale-[0.98]"
                  >
                    {t("existingEmailLoginCta")}
                  </Link>
                  <Link
                    href="/auth/forgot-password"
                    className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-fg transition-all duration-150 hover:border-primary/40 hover:text-primary active:scale-[0.98]"
                  >
                    {t("existingEmailResetCta")}
                  </Link>
                </div>
              </div>
            )}

            {state?.success === false &&
              !isDuplicateEmail &&
              !fieldErrors.full_name &&
              !fieldErrors.email &&
              !fieldErrors.password &&
              state.error && (
                <div
                  role="alert"
                  className="flex animate-[auth-shake_280ms_ease-in-out] items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
                >
                  <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{state.error}</span>
                </div>
              )}

            <button
              type="submit"
              disabled={pending || isRedirecting}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-90 ${
                isRedirecting
                  ? "bg-success text-white"
                  : pending
                    ? "bg-primary-deep text-primary-foreground"
                    : "bg-primary text-primary-foreground hover:bg-primary-deep active:bg-primary-deep"
              }`}
            >
              {isRedirecting ? (
                <>
                  <IconCheck className="h-4 w-4 shrink-0" />
                  <span>{t("successButton")}</span>
                </>
              ) : pending ? (
                <>
                  <IconLoader className="h-4 w-4 shrink-0 animate-spin" />
                  <span>{t("submitting")}</span>
                </>
              ) : (
                <span>{t("submit")}</span>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-muted">
            {t("hasAccount")}{" "}
            <Link
              href={loginHref}
              transitionTypes={["nav-back"]}
              className="font-semibold text-primary hover:underline"
            >
              {t("loginLink")}
            </Link>
          </p>
        </>
      )}
    </div>
  );
}

export default function RegisterPage() {
  const tAuth = useTranslations("auth");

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
          <div data-enter="item" className="flex w-full justify-center">
            <Suspense
              fallback={
                <div className="h-96 w-full max-w-md animate-pulse rounded-2xl bg-surface-subtle" />
              }
            >
              <RegisterForm />
            </Suspense>
          </div>
        </PageEntrance>
      </main>
    </PageTransition>
  );
}
