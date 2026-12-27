"use client";

import { Suspense, useActionState, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { login } from "@/app/actions/auth";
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

function LoginForm() {
  const t = useTranslations("auth.login");
  const tAuth = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") || "";
  const emailParam = searchParams.get("email") || "";
  const callbackErrorParam = searchParams.get("error");

  const [state, action, pending] = useActionState(login, initialState);
  const [email, setEmail] = useState(emailParam);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const isRedirecting = Boolean(state?.success && state.data?.redirectTo);
  const serverField = state?.success === false ? state.field : undefined;
  const emailHasError = Boolean(
    fieldErrors.email || (serverField === "email" && state?.success === false && state.error),
  );
  const passwordHasError = Boolean(
    fieldErrors.password || (serverField === "password" && state?.success === false && state.error),
  );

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

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const nextErrors: { email?: string; password?: string } = {};
    if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = t("emailError");
    }
    if (!password) {
      nextErrors.password = t("passwordError");
    }

    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors);
      e.preventDefault();
      return;
    }

    setFieldErrors({});
  }

  const registerHref = redirectParam
    ? `/auth/register?redirect=${encodeURIComponent(redirectParam)}`
    : "/auth/register";

  if (isRedirecting) {
    return (
      <ProfileLoadingScreen
        title={tAuth("loadingTitle")}
        subtitle={tAuth("loadingProfile")}
        badge={tAuth("loadingSubcopy")}
      />
    );
  }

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

      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg">{t("title")}</h1>
      </div>

      <form action={action} onSubmit={handleSubmit} noValidate className="space-y-5">
        <input type="hidden" name="redirect" value={redirectParam} />
        <input type="hidden" name="locale" value={locale} />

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
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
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
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="password" className="block text-sm font-semibold text-fg">
              {t("passwordLabel")}
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-xs font-semibold text-primary hover:underline"
            >
              {t("forgotLink")}
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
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
              {showPassword ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="mt-1.5 text-xs font-medium text-destructive" role="alert">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {callbackErrorParam && !(state?.success === false && state.error) && (
          <div
            role="alert"
            className="flex animate-[auth-shake_280ms_ease-in-out] items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
          >
            <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t("callbackError")}</span>
          </div>
        )}

        {state?.success === false && state.error && !fieldErrors.email && !fieldErrors.password && (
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
        {t("noAccount")}{" "}
        <Link
          href={registerHref}
          transitionTypes={["nav-forward"]}
          className="font-semibold text-primary hover:underline"
        >
          {t("registerLink")}
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  const tAuth = useTranslations("auth");

  return (
    <PageTransition transitionKey="auth-login">
      <main className="grid min-h-dvh bg-bg lg:grid-cols-2">
        {/* Left scenic brand panel */}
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

        {/* Right form panel */}
        <PageEntrance className="flex items-center justify-center px-6 py-12 sm:px-10">
          <div data-enter="item" className="flex w-full justify-center">
            <Suspense
              fallback={
                <div className="h-96 w-full max-w-md animate-pulse rounded-2xl bg-surface-subtle" />
              }
            >
              <LoginForm />
            </Suspense>
          </div>
        </PageEntrance>
      </main>
    </PageTransition>
  );
}
