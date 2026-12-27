"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import type { AuthErrorCode, AuthResult } from "@/lib/auth/errors";
import { isSafeInternalRedirect, mapAuthError } from "@/lib/auth/errors";
import { mapSupabaseError } from "@/lib/supabase/errors";
import { validateImageMagicBytes, type SupportedImageFormat } from "@/lib/supabase/storage";
import { createIpRateLimiter } from "@/lib/security/rate-limit";
import { logQueryError } from "@/lib/logger";
import { SITE_URL } from "@/lib/config/site";
import {
  forgotPasswordSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/schemas";
import type { Database } from "@/lib/supabase/database.types";

/* ──────────────────────────────────────────────
 * Helpers
 * ────────────────────────────────────────────── */

const IMAGE_CONTENT_TYPES: Record<SupportedImageFormat, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

async function resolveLocale(formData?: FormData): Promise<"es" | "en"> {
  const fromForm = formData?.get("locale");
  if (fromForm === "es" || fromForm === "en") {
    return fromForm;
  }
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get("NEXT_LOCALE")?.value;
  return fromCookie === "en" ? "en" : "es";
}

const loginIpLimiter = createIpRateLimiter(5 * 60_000, 12);
const loginEmailLimiter = createIpRateLimiter(10 * 60_000, 8);
const registerIpLimiter = createIpRateLimiter(10 * 60_000, 6);
const resetIpLimiter = createIpRateLimiter(15 * 60_000, 6);
const resetEmailLimiter = createIpRateLimiter(15 * 60_000, 4);
const avatarUserLimiter = createIpRateLimiter(10 * 60_000, 10);

function tMsg(locale: string, es: string, en: string): string {
  return locale === "en" ? en : es;
}

async function getRequestClientIp(): Promise<string> {
  const hdrs = await headers();
  return loginIpLimiter.getClientIp(hdrs);
}

/* ──────────────────────────────────────────────
 * Login
 * ────────────────────────────────────────────── */

export async function login(_prev: AuthResult | null, formData: FormData): Promise<AuthResult> {
  const locale = await resolveLocale(formData);
  const ip = await getRequestClientIp();
  if (loginIpLimiter.isLimited(ip)) {
    return {
      success: false,
      error: tMsg(
        locale,
        "Demasiados intentos. Espera unos minutos e intenta de nuevo.",
        "Too many attempts. Please wait a few minutes and try again.",
      ),
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0]?.toString();
    return {
      success: false,
      code: "validation",
      error:
        locale === "en"
          ? field === "email"
            ? "Please enter a valid email address."
            : "Please enter your password."
          : (issue?.message ?? "Correo y contraseña son requeridos."),
      field,
    };
  }

  if (loginEmailLimiter.isLimited(parsed.data.email.toLowerCase())) {
    return {
      success: false,
      error: tMsg(
        locale,
        "Demasiados intentos para este correo. Espera unos minutos e intenta de nuevo.",
        "Too many attempts for this email. Please wait a few minutes and try again.",
      ),
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    const errCode = error.code?.toLowerCase() ?? "";
    let code: AuthErrorCode | undefined;
    if (msg.includes("email not confirmed") || errCode === "email_not_confirmed") {
      code = "email_not_confirmed";
    } else if (msg.includes("invalid login credentials") || errCode === "invalid_credentials") {
      code = "invalid_credentials";
    }

    return {
      success: false,
      error: mapAuthError(error, locale),
      field: msg.includes("email") ? "email" : "password",
      code,
    };
  }

  revalidatePath("/", "layout");

  const redirectTo = formData.get("redirect") as string | null;
  const target = isSafeInternalRedirect(redirectTo) ? redirectTo : `/${locale}/mi-cuenta/perfil`;

  return {
    success: true,
    data: {
      redirectTo: target,
      email: parsed.data.email,
      message: tMsg(
        locale,
        "¡Todo correcto! Cargando tu perfil...",
        "All set! Loading your profile...",
      ),
    },
  };
}

/* ──────────────────────────────────────────────
 * Register
 * ────────────────────────────────────────────── */

export async function register(_prev: AuthResult | null, formData: FormData): Promise<AuthResult> {
  const locale = await resolveLocale(formData);
  const ip = await getRequestClientIp();
  if (registerIpLimiter.isLimited(ip)) {
    return {
      success: false,
      error: tMsg(
        locale,
        "Demasiados intentos de registro. Espera unos minutos e intenta de nuevo.",
        "Too many registration attempts. Please wait a few minutes and try again.",
      ),
    };
  }

  const parsed = registerSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0]?.toString();
    return {
      success: false,
      code: "validation",
      error:
        locale === "en"
          ? field === "full_name"
            ? "Enter your full name (at least 2 characters)."
            : field === "email"
              ? "Please enter a valid email address."
              : "Password must be at least 6 characters."
          : (issue?.message ?? "Datos de registro inválidos."),
      field,
    };
  }

  const redirectTo = formData.get("redirect") as string | null;
  const baseUrl = SITE_URL.replace(/\/$/, "");
  const confirmNext = isSafeInternalRedirect(redirectTo)
    ? redirectTo
    : `/${locale}/mi-cuenta/perfil`;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.full_name,
      },
      emailRedirectTo: `${baseUrl}/api/auth/callback?next=${encodeURIComponent(confirmNext)}`,
    },
  });

  const isDuplicateError = Boolean(
    error &&
    (error.code?.toLowerCase() === "user_already_exists" ||
      error.message.toLowerCase().includes("already registered")),
  );
  const isSilentDuplicate = Boolean(
    !error && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0,
  );

  if (isDuplicateError || isSilentDuplicate) {
    return {
      success: false,
      field: "email",
      code: "email_exists",
      error: tMsg(
        locale,
        "Ya existe una cuenta registrada con este correo electrónico. Puedes iniciar sesión o recuperar tu contraseña.",
        "An account is already registered with this email. You can sign in or reset your password.",
      ),
    };
  }

  if (error) {
    return {
      success: false,
      error: mapAuthError(error, locale),
      field: error.message.toLowerCase().includes("email") ? "email" : "password",
    };
  }

  revalidatePath("/", "layout");

  if (!data.session) {
    return {
      success: true,
      data: {
        email: parsed.data.email,
        requiresEmailConfirmation: true,
        message: tMsg(
          locale,
          "¡Cuenta creada correctamente! Revisa tu correo para confirmarla.",
          "Account created successfully! Check your email to confirm it.",
        ),
      },
    };
  }

  const target = isSafeInternalRedirect(redirectTo) ? redirectTo : `/${locale}/mi-cuenta/perfil`;
  return {
    success: true,
    data: {
      redirectTo: target,
      email: parsed.data.email,
      requiresEmailConfirmation: false,
      message: tMsg(
        locale,
        "¡Cuenta creada correctamente! Cargando tu perfil...",
        "Account created successfully! Loading your profile...",
      ),
    },
  };
}

/* ──────────────────────────────────────────────
 * Forgot / Reset Password
 * ────────────────────────────────────────────── */

export async function requestPasswordReset(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const locale = await resolveLocale(formData);
  const ip = await getRequestClientIp();
  if (resetIpLimiter.isLimited(ip)) {
    return {
      success: false,
      error: tMsg(
        locale,
        "Demasiadas solicitudes de recuperación. Espera unos minutos e intenta de nuevo.",
        "Too many reset requests. Please wait a few minutes and try again.",
      ),
    };
  }

  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error:
        locale === "en"
          ? "Please enter a valid email address."
          : (parsed.error.issues[0]?.message ?? "Correo inválido."),
      field: "email",
    };
  }

  if (resetEmailLimiter.isLimited(parsed.data.email.toLowerCase())) {
    return {
      success: false,
      error: tMsg(
        locale,
        "Demasiadas solicitudes para este correo. Espera unos minutos e intenta de nuevo.",
        "Too many requests for this email. Please wait a few minutes and try again.",
      ),
    };
  }

  const supabase = await createClient();
  const baseUrl = SITE_URL.replace(/\/$/, "");

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${baseUrl}/api/auth/callback?next=${encodeURIComponent(`/${locale}/auth/reset-password`)}`,
  });

  if (error) {
    logQueryError("requestPasswordReset", error);
  }

  // Always return neutral success so account existence cannot be enumerated.
  return {
    success: true,
    data: {
      message: tMsg(
        locale,
        "Si el correo está registrado, recibirás un enlace de recuperación.",
        "If an account exists for that email, you will receive a password reset link shortly.",
      ),
    },
  };
}

export async function resetPassword(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const locale = await resolveLocale(formData);
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm_password: formData.get("confirm_password"),
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      success: false,
      error:
        locale === "en"
          ? issue?.path[0] === "confirm_password"
            ? "Passwords do not match."
            : "Password must be at least 6 characters."
          : (issue?.message ?? "Contraseña inválida."),
      field: issue?.path[0]?.toString(),
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: tMsg(
        locale,
        "El enlace de recuperación expiró o no es válido. Solicita uno nuevo.",
        "The recovery link has expired or is invalid. Please request a new one.",
      ),
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      error: mapAuthError(error, locale),
    };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

/* ──────────────────────────────────────────────
 * Logout
 * ────────────────────────────────────────────── */

export async function logout(): Promise<AuthResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    logQueryError("logout", error);
  }

  revalidatePath("/", "layout");

  const locale = await resolveLocale();
  redirect(`/${locale}`);
}

/* ──────────────────────────────────────────────
 * Update Profile
 * ────────────────────────────────────────────── */

export async function updateProfile(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const supabase = await createClient();
  const locale = await resolveLocale(formData);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: tMsg(locale, "Debes iniciar sesión.", "You must be signed in."),
    };
  }

  const parsed = profileUpdateSchema.safeParse({
    full_name: formData.get("full_name"),
    phone: formData.get("phone") ?? "",
  });

  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      success: false,
      error:
        locale === "en"
          ? issue?.path[0] === "phone"
            ? "Invalid phone format."
            : "Please check your profile details."
          : (issue?.message ?? "Datos inválidos."),
      field: issue?.path[0]?.toString(),
    };
  }

  const updates: Database["public"]["Tables"]["profiles"]["Update"] = {
    full_name: parsed.data.full_name,
    phone: parsed.data.phone,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from("profiles").update(updates).eq("id", user.id);

  if (error) {
    return { success: false, error: mapSupabaseError(error, locale) };
  }

  revalidatePath("/", "layout");
  return { success: true };
}

/* ──────────────────────────────────────────────
 * Upload Avatar
 * ────────────────────────────────────────────── */

export async function uploadAvatar(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const supabase = await createClient();
  const locale = await resolveLocale(formData);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: tMsg(locale, "Debes iniciar sesión.", "You must be signed in."),
    };
  }

  if (avatarUserLimiter.isLimited(user.id)) {
    return {
      success: false,
      error: tMsg(
        locale,
        "Demasiadas actualizaciones de foto. Espera unos minutos.",
        "Too many photo updates. Please wait a few minutes.",
      ),
    };
  }

  const file = formData.get("avatar") as File | null;
  if (!file || file.size === 0) {
    return {
      success: false,
      error: tMsg(locale, "Selecciona una imagen.", "Please select an image."),
    };
  }

  if (file.size > 2 * 1024 * 1024) {
    return {
      success: false,
      error: tMsg(
        locale,
        "La imagen es muy grande. Máximo 2 MB.",
        "Image is too large. Maximum 2 MB.",
      ),
    };
  }

  const detectedExt = await validateImageMagicBytes(file);
  if (!detectedExt) {
    return {
      success: false,
      error: tMsg(
        locale,
        "Formato no soportado. Usa PNG, JPEG, WebP o GIF.",
        "Unsupported format. Use PNG, JPEG, WebP or GIF.",
      ),
    };
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const fileName = `${user.id}/${crypto.randomUUID()}.${detectedExt}`;

  const { error: uploadError } = await supabase.storage.from("avatars").upload(fileName, file, {
    contentType: IMAGE_CONTENT_TYPES[detectedExt],
    upsert: true,
  });

  if (uploadError) {
    return { success: false, error: mapSupabaseError(uploadError, locale) };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("avatars").getPublicUrl(fileName);

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (updateError) {
    await supabase.storage.from("avatars").remove([fileName]);
    return { success: false, error: mapSupabaseError(updateError, locale) };
  }

  if (currentProfile?.avatar_url) {
    const marker = `/avatars/${user.id}/`;
    const markerIdx = currentProfile.avatar_url.indexOf(marker);
    if (markerIdx !== -1) {
      const oldPath = currentProfile.avatar_url.slice(markerIdx + "/avatars/".length).split("?")[0];
      if (oldPath && oldPath !== fileName) {
        const { error: removeError } = await supabase.storage.from("avatars").remove([oldPath]);
        if (removeError) {
          logQueryError("uploadAvatar:removeOld", removeError);
        }
      }
    }
  }

  revalidatePath("/", "layout");
  return { success: true, data: { message: publicUrl } };
}
