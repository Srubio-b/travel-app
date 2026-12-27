import type { ActionResult } from "@/types";

/**
 * Auth operation result — a specialisation of `ActionResult` that can carry
 * a confirmation message on success (e.g. email verification pending).
 *
 * `field` is optional on errors and hints the form which input to highlight.
 */
export type AuthResult = ActionResult<{ message?: string }>;

/**
 * Returns true only for safe same-origin relative redirect paths.
 */
export function isSafeInternalRedirect(target: string | null | undefined): target is string {
  return Boolean(
    typeof target === "string" &&
    target.startsWith("/") &&
    !target.startsWith("//") &&
    !target.includes("\\") &&
    !/[\r\n\t]/.test(target),
  );
}

/**
 * Maps raw Supabase auth error messages/codes to user-safe, localised strings.
 *
 * Prevents leaking internal details (e.g. "User already registered" tells
 * an attacker that the email exists in the system). Keep the mapping
 * generic enough to not reveal which field is wrong for login.
 */
export function mapAuthError(error: { message: string; code?: string }, locale = "es"): string {
  const isEn = locale === "en";
  const m = error.message.toLowerCase();
  const c = error.code?.toLowerCase() ?? "";

  if (m.includes("invalid login credentials") || c === "invalid_credentials") {
    return isEn ? "Incorrect email or password." : "Correo o contraseña incorrectos.";
  }
  if (m.includes("email not confirmed") || c === "email_not_confirmed") {
    return isEn
      ? "Please confirm your email before signing in. Check your inbox."
      : "Confirma tu correo electrónico antes de iniciar sesión. Revisa tu bandeja de entrada.";
  }
  if (m.includes("user already registered") || c === "user_already_exists") {
    return isEn
      ? "An account with this email already exists."
      : "Ya existe una cuenta con este correo electrónico.";
  }
  if (m.includes("different from the old password") || c === "same_password") {
    return isEn
      ? "Your new password must be different from your previous password."
      : "La nueva contraseña debe ser diferente a la anterior.";
  }
  if (m.includes("password should be at least") || c === "weak_password") {
    return isEn
      ? "Password must be at least 6 characters long."
      : "La contraseña debe tener al menos 6 caracteres.";
  }
  if (
    c === "otp_expired" ||
    m.includes("token has expired") ||
    m.includes("invalid or has expired")
  ) {
    return isEn
      ? "This link has expired or is invalid. Please request a new one."
      : "El enlace expiró o no es válido. Solicita uno nuevo.";
  }
  if (
    m.includes("rate limit") ||
    m.includes("too many requests") ||
    c === "over_email_send_rate_limit"
  ) {
    return isEn
      ? "Too many attempts. Please wait a few minutes and try again."
      : "Demasiados intentos. Espera unos minutos e intenta de nuevo.";
  }
  if (c === "signup_disabled" || m.includes("signups not allowed")) {
    return isEn
      ? "New account registration is currently unavailable."
      : "El registro de nuevas cuentas no está disponible en este momento.";
  }
  if (m.includes("unable to validate email") || m.includes("invalid email")) {
    return isEn ? "Please enter a valid email address." : "Ingresa un correo electrónico válido.";
  }

  // Fallback — generic, safe message for unhandled errors
  return isEn
    ? "An authentication error occurred. Please try again."
    : "Ocurrió un error al autenticar. Inténtalo de nuevo.";
}
